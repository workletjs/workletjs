import { provideNgDocTitle } from '@ng-doc/app';
import { provideNgDocUiKitConfig } from '@ng-doc/ui-kit';
import assert from 'node:assert/strict';

import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { filter, firstValueFrom } from 'rxjs';

import { APP_ROUTES } from '../../app.routes';

vi.mock('@ng-doc/generated', () => ({ NG_DOC_ROUTING: [] }));

describe('Examples routes', () => {
  let harness: RouterTestingHarness;
  let router: Router;

  async function startDocs(): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(APP_ROUTES),
        provideNgDocTitle(({ categories, page }) =>
          [page, ...categories].filter(Boolean).join(' · '),
        ),
        provideNgDocUiKitConfig(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
    router.setUpLocationChangeListener();
  }

  beforeEach(startDocs);

  async function open(url: string): Promise<HTMLElement> {
    await harness.navigateByUrl(url);
    return currentPage();
  }

  function currentPage(): HTMLElement {
    const page = harness.routeNativeElement;
    assert.ok(page, `Expected a rendered page at ${router.url}`);
    return page;
  }

  function requiredElement<T extends Element>(parent: ParentNode, selector: string): T {
    const element = parent.querySelector<T>(selector);
    assert.ok(element, `Expected ${selector}`);
    return element;
  }

  it('opens a single ordered directory with separate links for examples with the same title', async () => {
    const page = await open('/examples');

    expect(router.url).toBe('/examples');
    expect(page.querySelector('h1')?.textContent).toBe('Examples');
    expect(document.title).toBe('Examples');
    expect(Array.from(page.querySelectorAll('li a'), (link) => link.getAttribute('href'))).toEqual([
      '/examples/simple-map',
      '/examples/image-tile-xyz',
      '/examples/xyz-source',
      '/examples/image-tile-xyz-esri',
    ]);
    expect(page.querySelector('a[href="/examples/image-tile-xyz"]')?.textContent).toContain(
      'ImageTile',
    );
  });

  it('restores and updates the query from an accessible search field', async () => {
    const page = await open('/examples?q=%20iMaGeTiLe%20');
    const search = requiredElement<HTMLInputElement>(page, 'input[type="search"]');

    expect(search.labels?.[0]?.textContent).toBe('Search examples');
    expect(search.value).toBe(' iMaGeTiLe ');
    expect(page.querySelectorAll('li a')).toHaveLength(2);
    expect(page.textContent).not.toContain('Simple Map');

    search.value = '  sIMPLE  ';
    search.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.parseUrl(router.url).queryParamMap.get('q')).toBe('  sIMPLE  ');
    expect(page.querySelectorAll('li a')).toHaveLength(1);
    expect(page.querySelector('li a')?.textContent).toContain('Simple Map');

    search.value = 'No such example';
    search.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(page.querySelector('[role="status"]')?.textContent).toContain('No examples found');
    expect(page.querySelectorAll('li a')).toHaveLength(0);

    requiredElement<HTMLButtonElement>(page, 'button[type="button"]').click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/examples');
    expect(search.value).toBe('');
    expect(page.querySelectorAll('li a')).toHaveLength(4);
  });

  it('opens a shareable detail with the corresponding preview, source, and component reference', async () => {
    const page = await open('/examples/image-tile-xyz');

    expect(router.url).toBe('/examples/image-tile-xyz');
    expect(page.querySelector('h1')?.textContent).toBe('XYZ');
    expect(document.title).toBe('XYZ · Examples');
    expect(page.querySelector('a[href="/components/sources/image-tile"]')?.textContent).toContain(
      'ImageTile',
    );

    const [preview, source] = page.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    expect(preview.getAttribute('aria-selected')).toBe('true');
    expect(page.textContent).toContain('Basic XYZ preview');
    source.click();
    harness.detectChanges();
    expect(page.querySelector('pre code')?.textContent).toContain('class ImageTileExample');

    const next = await open('/examples/image-tile-xyz-esri');
    expect(next.querySelector('[role="tab"]')?.getAttribute('aria-selected')).toBe('true');
    expect(next.textContent).toContain('Esri XYZ preview');
    expect(next.textContent).not.toContain('Basic XYZ preview');
  });

  it('keeps an unknown example address in Examples with a link to the full directory', async () => {
    const page = await open('/examples/missing-example');

    expect(router.url).toBe('/examples/missing-example');
    expect(page.querySelector('h1')?.textContent).toBe('Example not found');
    expect(document.title).toBe('Example not found · Examples');
    expect(page.querySelector('a[href="/examples"]')?.textContent).toContain('Back to examples');
    expect(page.querySelector('ng-doc-demo')).toBeNull();
  });

  it('keeps the search context for the return link without adding it to the shared detail URL', async () => {
    const page = await open('/examples?q=ImageTile');
    const result = requiredElement<HTMLAnchorElement>(page, 'a[href="/examples/image-tile-xyz"]');

    result.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/examples/image-tile-xyz');
    const back = requiredElement<HTMLAnchorElement>(currentPage(), 'a[href^="/examples?"]');
    expect(back.textContent).toContain('Back to examples');
    expect(back.getAttribute('href')).toBe('/examples?q=ImageTile');
    back.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/examples?q=ImageTile');
    expect(harness.routeNativeElement?.querySelectorAll('li a')).toHaveLength(2);
  });

  it.each([
    { type: 'reload', change: '?example=checked', expectedQuery: '?q=ImageTile' },
    { type: 'reload', change: '#map', expectedQuery: '?q=ImageTile' },
    { type: 'navigate', change: '?example=checked', expectedQuery: '' },
  ])(
    'restores the catalog visit on $type after a demo adds $change',
    async ({ type, change, expectedQuery }) => {
      const startUrl = window.location.href;
      const startState: unknown = window.history.state;
      const page = await open('/examples?q=ImageTile');
      const path = '/examples/image-tile-xyz';
      requiredElement<HTMLAnchorElement>(page, `a[href="${path}"]`).click();
      await harness.fixture.whenStable();
      harness.detectChanges();

      // Map Link uses native History, and the skip link starts a new Router navigation.
      const demoUrl = `${path}${change}`;
      if (change.startsWith('#')) {
        await open(demoUrl);
        window.history.replaceState(TestBed.inject(Location).getState(), '', demoUrl);
      } else {
        window.history.pushState(null, '', demoUrl);
      }
      window.dispatchEvent(new Event('pagehide'));

      const timing = Object.getOwnPropertyDescriptor(window.performance, 'getEntriesByType');
      Object.defineProperty(window.performance, 'getEntriesByType', {
        configurable: true,
        value: () => [{ type }],
      });
      try {
        TestBed.resetTestingModule();
        await startDocs();
        const detail = await open(demoUrl);
        const back = requiredElement<HTMLAnchorElement>(detail, 'a');
        expect(back.getAttribute('href')).toBe(`/examples${expectedQuery}`);
        back.click();
        await harness.fixture.whenStable();
        harness.detectChanges();
        expect(currentPage().querySelector<HTMLInputElement>('input')?.value).toBe(
          expectedQuery ? 'ImageTile' : '',
        );
      } finally {
        if (timing) Object.defineProperty(window.performance, 'getEntriesByType', timing);
        else Reflect.deleteProperty(window.performance, 'getEntriesByType');
        window.history.replaceState(startState, '', startUrl);
      }
    },
  );

  it('restores the current search when stepping back in browser history', async () => {
    const page = await open('/examples');
    const search = requiredElement<HTMLInputElement>(page, 'input[type="search"]');
    search.value = 'XYZ';
    search.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
    harness.detectChanges();

    requiredElement<HTMLAnchorElement>(page, 'li a').click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    const navigation = firstValueFrom(
      router.events.pipe(filter((event) => event instanceof NavigationEnd)),
    );
    TestBed.inject(Location).back();
    await navigation;
    harness.detectChanges();

    expect(router.url).toBe('/examples?q=XYZ');
    expect(harness.routeNativeElement?.querySelector('input')?.value).toBe('XYZ');
    expect(harness.routeNativeElement?.querySelectorAll('li a')).toHaveLength(3);
  });
});
