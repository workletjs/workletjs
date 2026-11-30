---
keyword: ImageTileSourcePage
---

Loads image tiles from URL templates or a custom tile loader.

## Examples

### XYZ

The ImageTile source is used for tile data that is accessed through URLs that include a zoom level
and tile grid x/y coordinates.

{{ NgDocActions.demo("WolImageTileXYZExampleComponent") }}

### XYZ Esri

This example loads ArcGIS REST tiles by supplying a URL template to `wolUrl`.

{{ NgDocActions.demo("WolImageTileXYZEsriExampleComponent") }}

### XYZ Retina Tiles

The default tile size is 256 by 256 pixels. This example requests 512-by-512-pixel images and
renders them at 256 by 256 pixels.

{{ NgDocActions.demo("WolImageTileXYZRetinaExampleComponent") }}

### Azure Maps

Enter your own Azure Maps subscription key to view the Satellite, Roads, and Dark raster basemaps.
The example requests copyright attribution for the active tileset and visible area.

Get a subscription key from your Azure Maps account by following the
[Azure Maps quickstart](https://learn.microsoft.com/en-us/azure/azure-maps/quick-demo-map-app). If
your account restricts cross-origin requests, add this site's origin to the allowed origins in your
[Azure Maps CORS settings](https://learn.microsoft.com/en-us/azure/azure-maps/azure-maps-authentication#cross-origin-resource-sharing-cors).

{{ NgDocActions.demo("WolImageTileAzureMapsExampleComponent") }}

{{ NgDocApi.api("packages/ngx-openlayers/source/image-tile/image-tile-source.component.ts#WolImageTileSourceComponent") }}
