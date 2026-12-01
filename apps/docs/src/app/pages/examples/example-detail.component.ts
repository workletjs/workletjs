import { NgDocCodeComponent } from '@ng-doc/app';

import { DOCUMENT, NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import type { ResolvedExample } from './example-data';

const reloadContextKey = 'workletjs:examples-reload';

@Component({
  selector: 'wol-docs-example-detail',
  imports: [NgComponentOutlet, NgDocCodeComponent, RouterLink],
  templateUrl: './example-detail.component.html',
  host: { '(window:pagehide)': 'saveReturnContext()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExampleDetailComponent {
  private readonly router = inject(Router);
  private readonly browser = inject(DOCUMENT).defaultView;

  protected readonly example = inject(ActivatedRoute).snapshot.data['example'] as
    | ResolvedExample
    | undefined;
  protected readonly returnQueryParams = this.readReturnQueryParams();

  protected saveReturnContext(): void {
    const browser = this.browser;
    if (!browser || !this.returnQueryParams) return;

    // An example can replace its history state while synchronizing its URL.
    try {
      browser.sessionStorage.setItem(
        reloadContextKey,
        JSON.stringify({ url: browser.location.href, q: this.returnQueryParams.q }),
      );
    } catch {
      // Router state still carries the query during normal navigation.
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
      return context?.url === browser.location.href &&
        typeof context.q === 'string' &&
        context.q.trim()
        ? { q: context.q }
        : null;
    } catch {
      return null;
    }
  }
}
