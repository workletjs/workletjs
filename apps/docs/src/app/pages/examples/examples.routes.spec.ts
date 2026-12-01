import { NgDocCodeComponent, provideNgDocTitle } from '@ng-doc/app';
import { provideNgDocUiKitConfig } from '@ng-doc/ui-kit';
import assert from 'node:assert/strict';

import { Clipboard } from '@angular/cdk/clipboard';
import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { filter, firstValueFrom } from 'rxjs';

import { APP_ROUTES } from '../../app.routes';

describe('Examples routes', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  const copy = vi.fn(() => true);
  const animate = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'animate');

  beforeEach(async () => {
    copy.mockClear();
    // Complete the copy tooltip's Web Animations API calls in jsdom.
    Object.defineProperty(HTMLElement.prototype, 'animate', {
      configurable: true,
      value: () => ({ finished: Promise.resolve() }),
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter(APP_ROUTES),
        provideNgDocTitle(({ categories, page }) =>
          [page, ...categories].filter(Boolean).join(' · '),
        ),
        provideNgDocUiKitConfig(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Clipboard, useValue: { copy } },
      ],
    }).overrideComponent(NgDocCodeComponent, { set: { styles: [] } });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
    router.setUpLocationChangeListener();
  });

  afterEach(() => {
    if (animate) {
      Object.defineProperty(HTMLElement.prototype, 'animate', animate);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    }
  });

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

  async function renderNavigation(): Promise<void> {
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it('lists named example cards with distinct selector links for equal titles', async () => {
    const page = await open('/examples');
    const cards = page.querySelectorAll('li a');

    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Examples');
    expect(document.title).toBe('Examples');
    expect(Array.from(cards, (card) => card.getAttribute('href'))).toEqual([
      '/examples/app-geotiff-reprojection-example',
      '/examples/wol-simple-map-example',
      '/examples/wol-image-tile-xyz-example',
      '/examples/wol-xyz-source-example',
      '/examples/wol-image-tile-xyz-esri-example',
    ]);
    expect(cards[2].textContent).toContain('ImageTile');
    expect(cards[2].textContent).toContain('Load image tiles using a URL template.');
  });

  it('restores URL search and updates results by component name or example title', async () => {
    const page = await open('/examples?q=%20iMaGeTiLe%20');
    const search = requiredElement<HTMLInputElement>(page, 'input[type="search"]');
    expect(search.labels?.[0]?.textContent?.trim()).toBe('Search examples');
    expect(search.value).toBe(' iMaGeTiLe ');
    expect(page.querySelectorAll('li a')).toHaveLength(2);

    search.value = '  sIMPLE  ';
    search.dispatchEvent(new Event('input'));
    await renderNavigation();

    expect(router.parseUrl(router.url).queryParamMap.get('q')).toBe('  sIMPLE  ');
    expect(page.querySelectorAll('li a')).toHaveLength(1);
    expect(page.querySelector('li a')?.textContent).toContain('Simple Map');

    search.value = 'No such example';
    search.dispatchEvent(new Event('input'));
    await renderNavigation();

    expect(page.querySelector('[role="status"]')?.textContent).toContain('No examples found');
    expect(page.querySelectorAll('li a')).toHaveLength(0);

    requiredElement<HTMLButtonElement>(page, 'button[type="button"]').click();
    await renderNavigation();

    expect(router.url).toBe('/examples');
    expect(search.value).toBe('');
    expect(page.querySelectorAll('li a')).toHaveLength(5);
  });

  it('opens an interactive preview, formatted description, and independently copyable source files in order', async () => {
    const page = await open('/examples/wol-image-tile-xyz-example');
    const title = requiredElement<HTMLElement>(page, 'h1');
    const preview = Array.from(page.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.trim() === 'Basic XYZ preview',
    );
    assert.ok(preview);
    const description = requiredElement<HTMLElement>(page, 'ul');
    const firstSource = requiredElement<HTMLElement>(page, 'pre');

    expect(title.textContent?.trim()).toBe('XYZ');
    expect(document.title).toBe('XYZ · Examples');
    expect(title.compareDocumentPosition(preview) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      preview.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      description.compareDocumentPosition(firstSource) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(page.querySelector('li code')?.textContent).toBe('url');
    expect(page.querySelector('a[href="components/sources/xyz"]')?.textContent).toBe(
      'Read about XYZ sources',
    );
    expect(page.querySelector('a[href="/components/sources/image-tile"]')?.textContent).toContain(
      'ImageTile',
    );

    preview.click();
    harness.detectChanges();
    expect(preview.textContent).toContain('Preview activated');
    expect(Array.from(page.querySelectorAll('pre code'), (line) => line.textContent)).toEqual([
      'class ImageTileExample {}',
      '<wol-map></wol-map>',
    ]);
    expect(page.textContent).toContain('example.ts');
    expect(page.textContent).toContain('example.html');

    const copyButtons = page.querySelectorAll<HTMLButtonElement>(
      'button[aria-label="Copy to clipboard"]',
    );
    expect(copyButtons).toHaveLength(2);
    copyButtons[0].click();
    copyButtons[1].click();
    expect(copy.mock.calls).toEqual([['class ImageTileExample {}'], ['<wol-map></wol-map>']]);

    const next = await open('/examples/wol-image-tile-xyz-esri-example');
    expect(next.textContent).toContain('Esri XYZ preview');
    expect(next.querySelector('pre code')?.textContent).toBe('class EsriExample {}');
  });

  it('keeps the active search in the directory history and the detail return link', async () => {
    const page = await open('/examples?q=ImageTile');
    const href = '/examples/wol-image-tile-xyz-example';
    requiredElement<HTMLAnchorElement>(page, `a[href="${href}"]`).click();
    await renderNavigation();

    expect(router.url).toBe(href);
    const back = requiredElement<HTMLAnchorElement>(currentPage(), 'header a');
    expect(back.getAttribute('href')).toBe('/examples?q=ImageTile');

    const navigation = firstValueFrom(
      router.events.pipe(filter((event) => event instanceof NavigationEnd)),
    );
    TestBed.inject(Location).back();
    await navigation;
    harness.detectChanges();

    expect(router.url).toBe('/examples?q=ImageTile');
    expect(currentPage().querySelector('input')?.value).toBe('ImageTile');

    requiredElement<HTMLAnchorElement>(currentPage(), `a[href="${href}"]`).click();
    await renderNavigation();
    requiredElement<HTMLAnchorElement>(currentPage(), 'header a').click();
    await renderNavigation();

    expect(router.url).toBe('/examples?q=ImageTile');
    expect(currentPage().querySelectorAll('li a')).toHaveLength(2);
  });

  it('opens a shared selector verbatim and returns directly to the full catalog', async () => {
    const page = await open('/examples/app-geotiff-reprojection-example');

    expect(page.querySelector('h1')?.textContent?.trim()).toBe('GeoTIFF Reprojection');
    expect(page.textContent).toContain('GeoTIFF preview');
    expect(page.querySelector('a[href="/examples"]')?.textContent).toContain('Back to examples');
  });

  it('keeps an unrecognized example address in Examples with a catalog link', async () => {
    const page = await open('/examples/removed-example');

    expect(router.url).toBe('/examples/removed-example');
    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Example not found');
    expect(document.title).toBe('Example not found · Examples');
    expect(page.querySelector('a[href="/examples"]')?.textContent).toContain('Back to examples');
  });
});
