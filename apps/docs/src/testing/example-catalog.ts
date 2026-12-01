import type { ExampleCatalogEntry } from '../app/pages/examples/example-data';

export const EXAMPLE_CATALOG: readonly ExampleCatalogEntry[] = [
  {
    id: 'app-geotiff-reprojection-example',
    title: 'GeoTIFF Reprojection',
    summary: 'Reproject an image source.',
    componentTitle: 'GeoTIFF',
    componentRoute: '/components/sources/geotiff',
  },
  {
    id: 'wol-xyz-source-example',
    title: 'XYZ',
    summary: 'Load tiles from a URL template.',
    componentTitle: 'XYZ',
    componentRoute: '/components/sources/xyz',
  },
  {
    id: 'wol-image-tile-xyz-esri-example',
    title: 'XYZ Esri',
    summary: 'Load Esri tiles using the ImageTile source.',
    componentTitle: 'ImageTile',
    componentRoute: '/components/sources/image-tile',
  },
  {
    id: 'wol-image-tile-xyz-example',
    title: 'XYZ',
    summary: 'Load image tiles using a URL template.',
    componentTitle: 'ImageTile',
    componentRoute: '/components/sources/image-tile',
  },
  {
    id: 'wol-simple-map-example',
    title: 'Simple Map',
    summary: 'A simple map with an OSM source.',
    componentTitle: 'Map',
    componentRoute: '/components/general/map',
  },
];
