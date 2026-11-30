import type { NgDocDemoAssets } from '@ng-doc/app';
import type { NgDocPage } from '@ng-doc/core';

import { Component } from '@angular/core';

@Component({ selector: 'wol-docs-image-tile-fixture', template: 'Basic XYZ preview' })
class ImageTileExample {}

@Component({ selector: 'wol-docs-esri-fixture', template: 'Esri XYZ preview' })
class EsriExample {}

@Component({ selector: 'wol-docs-simple-map-fixture', template: 'Simple Map preview' })
class SimpleMapExample {}

@Component({ selector: 'wol-docs-xyz-fixture', template: 'XYZ source preview' })
class XyzExample {}

export const EXAMPLE_LOADERS: Record<
  string,
  () => Promise<{ page: NgDocPage; demoAssets: NgDocDemoAssets }>
> = {
  '/components/general/map': async () => ({
    page: {
      title: 'Map',
      mdFile: './index.md',
      demos: { SimpleMapExample },
    },
    demoAssets: {},
  }),
  '/components/sources/xyz': async () => ({
    page: {
      title: 'XYZ',
      mdFile: './index.md',
      demos: { XyzExample },
    },
    demoAssets: {},
  }),
  '/components/sources/image-tile': async () => ({
    page: {
      title: 'ImageTile',
      mdFile: './index.md',
      demos: { ImageTileExample, EsriExample },
    },
    demoAssets: {
      ImageTileExample: [
        {
          title: 'TypeScript',
          code: '<pre><code class="language-typescript">class ImageTileExample {}</code></pre>',
        },
      ],
    },
  }),
};
