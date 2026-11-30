---
keyword: ClusterSourcePage
---

Layer source to cluster vector data. Works out of the box with point geometries. For other geometry
types, or if not all geometries should be considered for clustering, a custom
`geometryFunction`(`wolGeometryFunction` property) can be defined.

## Examples

### Clustered Features

This example shows how to do clustering on point features.

<!-- example-id: clustered-features -->

{{ NgDocActions.demo("WolClusteredFeaturesExampleComponent") }}

{{ NgDocApi.api("packages/ngx-openlayers/source/cluster/cluster-source.component.ts#WolClusterSourceComponent") }}
