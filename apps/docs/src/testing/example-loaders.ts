import { Component, input, signal } from '@angular/core';

import type { ExampleLoader } from '../app/pages/examples/example-data';

@Component({
  selector: 'wol-docs-preview-fixture',
  template: `
    <button type="button" (click)="activated.set(true)">
      {{ activated() ? 'Preview activated' : wolCaption() }}
    </button>
  `,
})
class PreviewFixture {
  readonly wolCaption = input('Map preview');
  protected readonly activated = signal(false);
}

export const EXAMPLE_LOADERS: Record<string, ExampleLoader> = {
  'app-geotiff-reprojection-example': async () => ({
    component: PreviewFixture,
    inputs: { wolCaption: 'GeoTIFF preview' },
    descriptionHtml: '<p>Reproject an image source.</p>',
    sources: [{ title: 'example.ts', code: '<pre><code>class GeoTIFFExample {}</code></pre>' }],
  }),
  'wol-simple-map-example': async () => ({
    component: PreviewFixture,
    descriptionHtml: '<p>A simple map with an OSM source.</p>',
    sources: [],
  }),
  'wol-image-tile-xyz-example': async () => ({
    component: PreviewFixture,
    inputs: { wolCaption: 'Basic XYZ preview' },
    descriptionHtml: `
      <p>Load image tiles using a URL template.</p>
      <ul><li>Configure the <code>url</code> of your source.</li></ul>
      <p><a href="components/sources/xyz">Read about XYZ sources</a>.</p>
    `,
    sources: [
      { title: 'example.ts', code: '<pre><code>class ImageTileExample {}</code></pre>' },
      { title: 'example.html', code: '<pre><code>&lt;wol-map&gt;&lt;/wol-map&gt;</code></pre>' },
    ],
  }),
  'wol-image-tile-xyz-esri-example': async () => ({
    component: PreviewFixture,
    inputs: { wolCaption: 'Esri XYZ preview' },
    descriptionHtml: '<p>Load Esri tiles using the ImageTile source.</p>',
    sources: [{ title: 'esri.ts', code: '<pre><code>class EsriExample {}</code></pre>' }],
  }),
  'wol-xyz-source-example': async () => ({
    component: PreviewFixture,
    descriptionHtml: '<p>Load tiles from a URL template.</p>',
    sources: [],
  }),
};
