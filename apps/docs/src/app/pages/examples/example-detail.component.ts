import { type NgDocDemoAssets, NgDocDemoComponent, NgDocRootPage } from '@ng-doc/app';
import type { NgDocPage } from '@ng-doc/core';

import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ExampleCatalogEntry } from './example-catalog-entry';

const reloadContextKey = 'workletjs:examples-reload';

interface ResolvedExample {
  readonly entry: ExampleCatalogEntry;
  readonly page: NgDocPage;
  readonly demoAssets: NgDocDemoAssets;
}

@Component({
  selector: 'wol-docs-example-detail',
  imports: [NgDocDemoComponent, RouterLink],
  templateUrl: './example-detail.component.html',
  styleUrl: './example-detail.component.scss',
  viewProviders: [{ provide: NgDocRootPage, useExisting: ExampleDetailComponent }],
  host: { '(window:pagehide)': 'saveReturnContext()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExampleDetailComponent extends NgDocRootPage {
  private readonly router = inject(Router);
  private readonly browser = inject(DOCUMENT).defaultView;

  protected readonly example = inject(ActivatedRoute).snapshot.data['example'] as
    | ResolvedExample
    | undefined;
  protected readonly returnQueryParams = this.readReturnQueryParams();

  override readonly pageType = 'guide';
  override readonly pageContent = '';
  override readonly editSourceFileUrl = undefined;
  override readonly viewSourceFileUrl = undefined;
  override readonly page = this.example?.page;
  override readonly demoAssets = this.example?.demoAssets;

  protected saveReturnContext(): void {
    const browser = this.browser;
    if (!browser || !this.returnQueryParams) return;

    // Demo interactions can create history entries that omit the catalog's navigation state.
    try {
      browser.sessionStorage.setItem(
        reloadContextKey,
        JSON.stringify({ url: browser.location.href, q: this.returnQueryParams.q }),
      );
    } catch {
      // The back link still uses router state if the browser blocks storage.
    }
  }

  private readReturnQueryParams(): { q: string } | null {
    const query: unknown = this.router.currentNavigation()?.extras.state?.['examplesQuery'];
    if (typeof query === 'string') return query.trim() ? { q: query } : null;

    const browser = this.browser;
    if (!browser || this.router.navigated) return null;

    try {
      const saved = browser.sessionStorage.getItem(reloadContextKey);
      browser.sessionStorage.removeItem(reloadContextKey);
      const [navigation] = browser.performance.getEntriesByType?.('navigation') ?? [];
      if (!saved || (navigation as PerformanceNavigationTiming | undefined)?.type !== 'reload') {
        return null;
      }
      const context = JSON.parse(saved) as { url?: unknown; q?: unknown } | null;
      return context?.url === browser.location.href && typeof context.q === 'string'
        ? { q: context.q }
        : null;
    } catch {
      return null;
    }
  }
}
