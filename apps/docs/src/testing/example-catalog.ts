export const EXAMPLE_CATALOG = [
  {
    id: 'xyz-source',
    title: 'XYZ',
    componentTitle: 'XYZ',
    componentRoute: '/components/sources/xyz',
    demoKey: 'XyzExample',
  },
  {
    id: 'image-tile-xyz-esri',
    title: 'XYZ Esri',
    componentTitle: 'ImageTile',
    componentRoute: '/components/sources/image-tile',
    demoKey: 'ImageTileExample',
    inputs: { provider: 'Esri' },
  },
  {
    id: 'simple-map',
    title: 'Simple Map',
    componentTitle: 'Map',
    componentRoute: '/components/general/map',
    demoKey: 'SimpleMapExample',
  },
  {
    id: 'image-tile-xyz',
    title: 'XYZ',
    componentTitle: 'ImageTile',
    componentRoute: '/components/sources/image-tile',
    demoKey: 'ImageTileExample',
  },
] as const;
