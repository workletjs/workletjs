import type { NgDocDemoAsset } from '@ng-doc/app';

import type { Type } from '@angular/core';

export interface ExampleCatalogEntry {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly componentTitle: string;
  readonly componentRoute: string;
}

export interface ExampleDetails {
  readonly component: Type<unknown>;
  readonly inputs?: Record<string, unknown>;
  readonly descriptionHtml: string;
  readonly sources: readonly NgDocDemoAsset[];
}

export type ExampleLoader = () => Promise<ExampleDetails>;

export interface ResolvedExample {
  readonly entry: ExampleCatalogEntry;
  readonly details: ExampleDetails;
}
