import type { Routes } from '@angular/router';

import { EXAMPLE_CATALOG } from '@workletjs/docs-examples/catalog';
import { EXAMPLE_LOADERS } from '@workletjs/docs-examples/loaders';

import type { ResolvedExample } from './example-data';

const loadExampleDetail = () =>
  import('./example-detail.component').then(({ ExampleDetailComponent }) => ExampleDetailComponent);

const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./examples-catalog.component').then(
        ({ ExamplesCatalogComponent }) => ExamplesCatalogComponent,
      ),
  },
  ...EXAMPLE_CATALOG.map((entry) => ({
    path: entry.id,
    title: entry.title,
    data: { ngDocTitle: 'page' },
    loadComponent: loadExampleDetail,
    resolve: {
      example: async (): Promise<ResolvedExample> => ({
        entry,
        details: await EXAMPLE_LOADERS[entry.id](),
      }),
    },
  })),
  {
    path: '**',
    title: 'Example not found',
    data: { ngDocTitle: 'page' },
    loadComponent: loadExampleDetail,
  },
];

export default routes;
