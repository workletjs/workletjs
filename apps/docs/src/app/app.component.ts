import {
  NG_DOC_CONTEXT,
  NgDocCustomSidebarDirective,
  NgDocNavbarComponent,
  NgDocRootComponent,
  NgDocThemeToggleComponent,
} from '@ng-doc/app';
import {
  NgDocButtonIconComponent,
  NgDocIconComponent,
  NgDocTooltipDirective,
} from '@ng-doc/ui-kit';

import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';

import { filter, map } from 'rxjs/operators';

import { LayoutSidebarComponent } from './components/layout-sidebar';

const PRIMARY_LINKS = [
  { section: 'guides', title: 'Guides', route: '/guides/get-started/overview' },
  { section: 'components', title: 'Components', route: '/components' },
  { section: 'examples', title: 'Examples', route: '/examples' },
] as const;

@Component({
  selector: 'wol-docs-root',
  imports: [
    RouterLink,
    RouterOutlet,
    NgDocRootComponent,
    NgDocNavbarComponent,
    NgDocButtonIconComponent,
    NgDocIconComponent,
    NgDocThemeToggleComponent,
    NgDocTooltipDirective,
    NgDocCustomSidebarDirective,
    LayoutSidebarComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-ng-doc-is-landing]': 'isLandingPage()',
  },
})
export class AppComponent {
  protected readonly context = inject(NG_DOC_CONTEXT);
  protected readonly year = new Date().getFullYear();
  protected readonly primaryLinks = PRIMARY_LINKS;

  private readonly router = inject(Router);
  private readonly location = inject(Location);

  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.currentPath()),
    ),
    { initialValue: this.currentPath() },
  );

  protected readonly isLandingPage = computed(() => this.path() === '/');

  protected readonly section = computed(() => {
    const firstSegment = this.path().split('/')[1];
    return this.primaryLinks.find((link) => link.section === firstSegment)?.section ?? null;
  });

  protected readonly hasDocumentationSidebar = computed(
    () => !this.isLandingPage() && this.section() !== 'examples',
  );

  protected readonly navigation = computed(() => {
    const section = this.section();

    if (section) {
      return (
        this.context.navigation.find((nav) => nav.route.startsWith(`/${section}`))?.children ?? []
      );
    }

    return this.context.navigation;
  });

  protected closeSiteSections(
    disclosure: HTMLDetailsElement,
    trigger: HTMLElement,
    event?: Event,
  ): void {
    if (!disclosure.open) {
      return;
    }

    event?.stopPropagation();
    disclosure.open = false;
    trigger.focus({ preventScroll: true });
  }

  private currentPath(): string {
    return '/' + this.location.path().split(/[?#]/)[0].replace(/^\//, '');
  }
}
