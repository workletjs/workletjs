import { type NgDocDemoAssets, NgDocDemoComponent, NgDocRootPage } from '@ng-doc/app';
import type { NgDocPage } from '@ng-doc/core';

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ExampleCatalogEntry } from './example-catalog-entry';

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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExampleDetailComponent extends NgDocRootPage {
  // Read navigation state before the preview can write its own map state to the history entry.
  private readonly examplesQuery: unknown =
    inject(Router).currentNavigation()?.extras.state?.['examplesQuery'];

  protected readonly example = inject(ActivatedRoute).snapshot.data['example'] as
    | ResolvedExample
    | undefined;
  protected readonly returnQueryParams =
    typeof this.examplesQuery === 'string' && this.examplesQuery.trim()
      ? { q: this.examplesQuery }
      : null;

  override readonly pageType = 'guide';
  override readonly pageContent = '';
  override readonly editSourceFileUrl = undefined;
  override readonly viewSourceFileUrl = undefined;
  override readonly page = this.example?.page;
  override readonly demoAssets = this.example?.demoAssets;
}
