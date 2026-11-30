---
keyword: TileArcGISRestSourcePage
---

Layer source for tile data from ArcGIS Rest services. Map and Image Services are supported.

For cached ArcGIS services, better performance is available using the [XYZ](/sources/xyz) source
component.

## Examples

### Tiled ArcGIS MapServer

This example shows how to use an ArcGIS REST MapService as tiles. This source type supports Map and
Image Services. For cached ArcGIS services, better performance is available by using
[XYZ](/sources/xyz) source component instead.

<!-- example-id: arc-gis-tiled -->

{{ NgDocActions.demo("WolArcGISTiledExampleComponent") }}

{{ NgDocApi.api("packages/ngx-openlayers/source/tile-arcgis-rest/tile-arcgis-rest-source.component.ts#WolTileArcGISRestSourceComponent") }}
