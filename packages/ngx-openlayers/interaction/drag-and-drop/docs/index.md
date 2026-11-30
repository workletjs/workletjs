---
keyword: DragAndDropInteractionPage
---

Interaction component that handles input of vector data by drag and drop.

## Examples

### Drag-and-Drop

Example of using the `drag-and-drop` interaction. Drag and drop `GPX`, `GeoJSON`, `IGC`, `KML`, or
`TopoJSON` files on to the map. There is no projection transform support, so this will only work
with data in `EPSG:4326` and `EPSG:3857`.

<!-- example-id: drag-and-drop-interaction -->

{{ NgDocActions.demo("WolDragAndDropInteractionExampleComponent") }}

{{ NgDocApi.api("packages/ngx-openlayers/interaction/drag-and-drop/drag-and-drop-interaction.component.ts#WolDragAndDropInteractionComponent") }}
