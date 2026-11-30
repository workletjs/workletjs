import { Routes } from '@angular/router';

import { EXAMPLE_CATALOG } from '@workletjs/docs-examples/catalog';
import { EXAMPLE_LOADERS } from '@workletjs/docs-examples/loaders';

import { ExampleCatalogEntry } from './example-catalog-entry';

const examples: readonly ExampleCatalogEntry[] = EXAMPLE_CATALOG;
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
  ...examples.map((entry) => ({
    path: entry.id,
    title: entry.title,
    data: { ngDocTitle: 'page' },
    loadComponent: loadExampleDetail,
    resolve: {
      example: async () => ({
        entry,
        ...(await EXAMPLE_LOADERS[entry.componentRoute]()),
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
