## 22.3.0 (2026-12-24)

### 🚀 Features

- **docs:** expose examples in primary navigation ([affd3ca](https://github.com/workletjs/workletjs/commit/affd3ca))
- **docs:** generate the component example catalog ([b553183](https://github.com/workletjs/workletjs/commit/b553183))
- **docs:** add searchable component example pages ([bc461ae](https://github.com/workletjs/workletjs/commit/bc461ae))

### 🩹 Fixes

- **docs:** preserve Azure basemap fallback and projection ([9896511](https://github.com/workletjs/workletjs/commit/9896511))
- **docs:** let users retry Azure Maps attribution ([f9f0174](https://github.com/workletjs/workletjs/commit/f9f0174))
- **docs:** guard Azure Maps attribution by viewport ([7bf826e](https://github.com/workletjs/workletjs/commit/7bf826e))
- **docs:** isolate Azure Maps key sessions ([99fb00c](https://github.com/workletjs/workletjs/commit/99fb00c))
- **docs:** preserve Pages deep links across deployments ([99649e8](https://github.com/workletjs/workletjs/commit/99649e8))
- **docs:** honor rendered examples and compiler paths ([9a4f2f4](https://github.com/workletjs/workletjs/commit/9a4f2f4))
- **docs:** expose page metadata to example templates ([78a0211](https://github.com/workletjs/workletjs/commit/78a0211))
- **docs:** use uniform example card heights ([b6fda1f](https://github.com/workletjs/workletjs/commit/b6fda1f))
- **docs:** truncate example card titles to one line ([8a609ef](https://github.com/workletjs/workletjs/commit/8a609ef))
- **docs:** match examples to NgDoc content width ([1a48fc4](https://github.com/workletjs/workletjs/commit/1a48fc4))
- **docs:** expand example source code to full height ([3e5f403](https://github.com/workletjs/workletjs/commit/3e5f403))

### 📦 Build

- **docs:** upgrade ng-doc to 22.2.1 ([a3f54a1](https://github.com/workletjs/workletjs/commit/a3f54a1))
- **ngx-openlayers:** use Angular library builder ([13a0311](https://github.com/workletjs/workletjs/commit/13a0311))

### ⬆️ Core Dependency Updates

- **deps:** upgrade Angular and Nx toolchain ([16f225a](https://github.com/workletjs/workletjs/commit/16f225a))

### ❤️ Thank You

- Chao @Jonnytoshen

## 22.2.0 (2026-10-23)

### 🚀 Features

- **docs:** add top-level documentation navigation ([3330d1e](https://github.com/workletjs/workletjs/commit/3330d1e))
- **docs:** rebuild section navigation and sidebar layout ([f7fedda](https://github.com/workletjs/workletjs/commit/f7fedda))
- **docs:** improve page titles and navigation loading ([c672baa](https://github.com/workletjs/workletjs/commit/c672baa))
- **docs:** add interactive landing map demo ([d2616e8](https://github.com/workletjs/workletjs/commit/d2616e8))
- **docs:** rebuild landing quick-start journey ([cdd4663](https://github.com/workletjs/workletjs/commit/cdd4663))
- **geozarr-source:** add GeoZarr source component and public behavior tests ([9e925c7](https://github.com/workletjs/workletjs/commit/9e925c7))
- **geozarr-source:** add interactive GeoZarr example ([47b34b9](https://github.com/workletjs/workletjs/commit/47b34b9))
- **google-source:** add wolFetchSessionToken input ([f408ca5](https://github.com/workletjs/workletjs/commit/f408ca5))
- **raster-source:** add Raster source interpolation input ([595b455](https://github.com/workletjs/workletjs/commit/595b455))
- **schematics:** add collection build and library packaging ([76978c0](https://github.com/workletjs/workletjs/commit/76978c0))
- **schematics:** configure ng add dependencies and styles ([db8683e](https://github.com/workletjs/workletjs/commit/db8683e))
- **schematics:** add optional routed map example ([6f807fe](https://github.com/workletjs/workletjs/commit/6f807fe))
- **schematics:** generate a complete map application ([e42529b](https://github.com/workletjs/workletjs/commit/e42529b))
- **sentinel-hub-source:** add SentinelHub wolFormat input ([374dafb](https://github.com/workletjs/workletjs/commit/374dafb))
- **source:** add DataTile alpha band input ([320b7e8](https://github.com/workletjs/workletjs/commit/320b7e8))

### 🩹 Fixes

- **docs:** allow generated NgDoc imports ([f8edf7a](https://github.com/workletjs/workletjs/commit/f8edf7a))
- **docs:** align custom layout with ng-doc 22 sidebar ([2d348d3](https://github.com/workletjs/workletjs/commit/2d348d3))
- **docs:** normalize absent legacy route fragments ([0bcaaf7](https://github.com/workletjs/workletjs/commit/0bcaaf7))
- **docs:** reset the usage example view synchronously ([62ced6d](https://github.com/workletjs/workletjs/commit/62ced6d))
- **schematics:** isolate generated map tests from library runtime ([bd952cf](https://github.com/workletjs/workletjs/commit/bd952cf))
- **schematics:** handle deferred styles and mutable aliases ([a28397a](https://github.com/workletjs/workletjs/commit/a28397a))
- **schematics:** ignore outlets in non-bindable subtrees ([919e102](https://github.com/workletjs/workletjs/commit/919e102))
- **source:** preserve native Raster sampling for dynamic inputs ([32083ea](https://github.com/workletjs/workletjs/commit/32083ea))

### ⬆️ Core Dependency Updates

- clarify Angular 22.2 source compatibility ([14437dd](https://github.com/workletjs/workletjs/commit/14437dd))
- **deps:** upgrade OpenLayers to 10.11.0 ([5bb09eb](https://github.com/workletjs/workletjs/commit/5bb09eb))

### ❤️ Thank You

- Jonnytoshen

## 22.0.1 (2026-08-13)

### 🩹 Fixes

- **docs:** dedupe ng-doc dependency resolution ([d56a906](https://github.com/workletjs/workletjs/commit/d56a906))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

# 22.0.0 (2026-08-07)

### 🚀 Features

- **image-layer:** add wolBackground input to ImageLayer ([8047210](https://github.com/workletjs/workletjs/commit/8047210))
- **modify-interaction:** add wolSharedVerticesEqual input to Modify ([4357e4f](https://github.com/workletjs/workletjs/commit/4357e4f))
- **release:** render core dependency updates ([8a501e1](https://github.com/workletjs/workletjs/commit/8a501e1))

### 🩹 Fixes

- **ci:** checkout tag via explicit refs/tags/ ref with detached HEAD ([130558a](https://github.com/workletjs/workletjs/commit/130558a))
- **ci:** restore CodeQL merge protection results ([6a4045b](https://github.com/workletjs/workletjs/commit/6a4045b))
- **ci:** skip latest docs deploys for prerelease tags ([08fecb0](https://github.com/workletjs/workletjs/commit/08fecb0))
- **ci:** serialize docs deploy jobs ([64a1870](https://github.com/workletjs/workletjs/commit/64a1870))
- **ci:** keep deploy commit messages single-line ([558acbf](https://github.com/workletjs/workletjs/commit/558acbf))
- **release:** include core dependency upgrades ([31fc4ff](https://github.com/workletjs/workletjs/commit/31fc4ff))
- **release:** address changelog review feedback ([1d7af36](https://github.com/workletjs/workletjs/commit/1d7af36))
- **release:** handle npm prerelease dist-tags ([055f100](https://github.com/workletjs/workletjs/commit/055f100))
- **release:** mark GitHub prereleases ([6ec4663](https://github.com/workletjs/workletjs/commit/6ec4663))
- **release:** ignore build metadata in dist-tags ([73c1dfb](https://github.com/workletjs/workletjs/commit/73c1dfb))
- **release:** include all projects in nx release group ([c9f5ea3](https://github.com/workletjs/workletjs/commit/c9f5ea3))

### ⬆️ Core Dependency Updates

- update Angular 22 compatibility ([c0eeef5](https://github.com/workletjs/workletjs/commit/c0eeef5))
- **deps:** upgrade ol to 10.9.0 ([7468243](https://github.com/workletjs/workletjs/commit/7468243))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

## 22.0.0-beta.2 (2026-08-03)

### 🩹 Fixes

- **ci:** skip latest docs deploys for prerelease tags ([08fecb0](https://github.com/workletjs/workletjs/commit/08fecb0))
- **ci:** serialize docs deploy jobs ([64a1870](https://github.com/workletjs/workletjs/commit/64a1870))
- **ci:** keep deploy commit messages single-line ([558acbf](https://github.com/workletjs/workletjs/commit/558acbf))
- **release:** include all projects in nx release group ([c9f5ea3](https://github.com/workletjs/workletjs/commit/c9f5ea3))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

## 22.0.0-beta.1 (2026-07-24)

### 🚀 Features

- **image-layer:** add wolBackground input to ImageLayer ([8047210](https://github.com/workletjs/workletjs/commit/8047210))
- **modify-interaction:** add wolSharedVerticesEqual input to Modify ([4357e4f](https://github.com/workletjs/workletjs/commit/4357e4f))

### 🩹 Fixes

- **release:** handle npm prerelease dist-tags ([055f100](https://github.com/workletjs/workletjs/commit/055f100))
- **release:** mark GitHub prereleases ([6ec4663](https://github.com/workletjs/workletjs/commit/6ec4663))
- **release:** ignore build metadata in dist-tags ([73c1dfb](https://github.com/workletjs/workletjs/commit/73c1dfb))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

## 22.0.0-beta.0 (2026-07-20)

### 🚀 Features

- **release:** render core dependency updates ([8a501e1](https://github.com/workletjs/workletjs/commit/8a501e1))

### 🩹 Fixes

- **ci:** checkout tag via explicit refs/tags/ ref with detached HEAD ([130558a](https://github.com/workletjs/workletjs/commit/130558a))
- **ci:** restore CodeQL merge protection results ([6a4045b](https://github.com/workletjs/workletjs/commit/6a4045b))
- **release:** include core dependency upgrades ([31fc4ff](https://github.com/workletjs/workletjs/commit/31fc4ff))
- **release:** address changelog review feedback ([1d7af36](https://github.com/workletjs/workletjs/commit/1d7af36))

### ⬆️ Core Dependency Updates

- update Angular 22 compatibility ([c0eeef5](https://github.com/workletjs/workletjs/commit/c0eeef5))
- **deps:** upgrade ol to 10.9.0 ([7468243](https://github.com/workletjs/workletjs/commit/7468243))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

## 21.2.0 (2026-04-07)

### 🩹 Fixes

- correct migrations.json filename in .prettierignore ([bfe8331](https://github.com/workletjs/workletjs/commit/bfe8331))
- **image-wms-source:** correct casing of wolImageLoadError output property ([7d44161](https://github.com/workletjs/workletjs/commit/7d44161))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

## 21.1.0 (2026-03-27)

### 🚀 Features

- **module:data-tile-source:** add supports for Flow layer component
  ([d4a2f03](https://github.com/workletjs/workletjs/commit/d4a2f03))
- **module:draw:** handle wolFreehand changes in ngOnChanges
  ([5277981](https://github.com/workletjs/workletjs/commit/5277981))
- **module:flow-layer:** add Flow layer component
  ([01c6d9b](https://github.com/workletjs/workletjs/commit/01c6d9b))
- **module:map:** validate wolPixelRatio input before setting pixel ratio
  ([607749c](https://github.com/workletjs/workletjs/commit/607749c))
- **module:modify:** add wolFilter input to WolModifyInteractionComponent
  ([7216994](https://github.com/workletjs/workletjs/commit/7216994))
- **module:ogc-map-source:** add WolOGCMapSourceComponent wrapping ol/source/OGCMap
  ([f59c700](https://github.com/workletjs/workletjs/commit/f59c700))
- **module:vector-tile:** enhance useVectorTileSourceHostRef to support WebGLVectorTileLayer
  ([cefaaca](https://github.com/workletjs/workletjs/commit/cefaaca))
- **module:webgl-vector-tile-layer:** add WolWebGLVectorTileLayer component
  ([33f6f41](https://github.com/workletjs/workletjs/commit/33f6f41))
- **module:webgl-vector-tile-layer:** add example component and update documentation
  ([1914374](https://github.com/workletjs/workletjs/commit/1914374))
- **ngx-openlayers:** handle wolPixelRatio input changes in ngOnChanges
  ([10648ef](https://github.com/workletjs/workletjs/commit/10648ef))
- **sources:** add wolReferrerPolicy input to various source components
  ([03d7eff](https://github.com/workletjs/workletjs/commit/03d7eff))

### 🩹 Fixes

- **module:drag-and-drop:** prevent fitting map view with null extent
  ([f4dcc2e](https://github.com/workletjs/workletjs/commit/f4dcc2e))
- **module:geotiff-source:** pass attributions in GeoTIFF constructor
  ([66be91e](https://github.com/workletjs/workletjs/commit/66be91e))
- **module:ogc-map-source:** update wolPropertyChange output type to ObjectEvent
  ([2c079bc](https://github.com/workletjs/workletjs/commit/2c079bc))
- **module:ogc-map-source:** update comment to clarify source setting timing for image layer
  ([9eb3180](https://github.com/workletjs/workletjs/commit/9eb3180))
- **module:overview-map-control:** correct nput property name from 'wolColapsed' to 'wolCollapsed'
  ([19c8338](https://github.com/workletjs/workletjs/commit/19c8338))
- **tests:** replace non-null assertions and unused vars in spec files
  ([9e29b75](https://github.com/workletjs/workletjs/commit/9e29b75))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

# 21.0.0 (2026-02-10)

### 🚀 Features

- migrate Angular to v21 ([7a59da6](https://github.com/workletjs/workletjs/commit/7a59da6))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

## 0.7.0 (2026-01-05)

### 🚀 Features

- **module:circle-geometry:** add circle geometry component
  ([025c1b8](https://github.com/workletjs/workletjs/commit/025c1b8))
- **module:feature:** add Feature component
  ([eb0acb7](https://github.com/workletjs/workletjs/commit/eb0acb7))
- **module:geometry:** add geometry host reference and public API
  ([06c383f](https://github.com/workletjs/workletjs/commit/06c383f))
- **module:line-string-geometry:** add LineString geometry component
  ([58d34e6](https://github.com/workletjs/workletjs/commit/58d34e6))
- **module:multi-line-string-geometry:** add MultiLineString geometry component
  ([607d217](https://github.com/workletjs/workletjs/commit/607d217))
- **module:multi-point-geometry:** add MultiPoint geometry component
  ([6e20067](https://github.com/workletjs/workletjs/commit/6e20067))
- **module:multi-polygon-geometry:** add MultiPolygon geometry component
  ([087c135](https://github.com/workletjs/workletjs/commit/087c135))
- **module:point-geometry:** add Point geometry component
  ([47711e0](https://github.com/workletjs/workletjs/commit/47711e0))
- **module:polygon-geometry:** add Polygon geometry component
  ([e832536](https://github.com/workletjs/workletjs/commit/e832536))
- **module:utils:** add isNotNil util
  ([8e71bc1](https://github.com/workletjs/workletjs/commit/8e71bc1))

### 🩹 Fixes

- **module:layer-group:** wrap layers in a Collection when setting layers
  ([2840f6a](https://github.com/workletjs/workletjs/commit/2840f6a))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

## 0.6.0 (2025-12-19)

### 🚀 Features

- **module:dbl-click-drag-zoom:** add DblClickDragZoom interaction component
  ([f7fe563](https://github.com/workletjs/workletjs/commit/f7fe563))
- **module:double-click-zoom:** add DoubleClickZoom interaction component
  ([ccab6b9](https://github.com/workletjs/workletjs/commit/ccab6b9))
- **module:drag-and-drop:** add DragAndDrop interaction component
  ([0257f9e](https://github.com/workletjs/workletjs/commit/0257f9e))
- **module:drag-box:** add DragBox interaction component
  ([2b4a95b](https://github.com/workletjs/workletjs/commit/2b4a95b))
- **module:drag-pan:** add DragPan interaction component
  ([f5f9662](https://github.com/workletjs/workletjs/commit/f5f9662))
- **module:drag-rotate:** add DragRotate interaction component
  ([edbde5d](https://github.com/workletjs/workletjs/commit/edbde5d))
- **module:drag-rotate-and-zoom:** add DragRotateAndZoom interaction component
  ([20969a4](https://github.com/workletjs/workletjs/commit/20969a4))
- **module:drag-zoom:** add DragZoom interaction component
  ([ad41ec3](https://github.com/workletjs/workletjs/commit/ad41ec3))
- **module:draw:** add Draw interaction component
  ([0f3e19e](https://github.com/workletjs/workletjs/commit/0f3e19e))
- **module:extent:** add Extent interaction component
  ([bd8d990](https://github.com/workletjs/workletjs/commit/bd8d990))
- **module:interaction:** add interaction module with public API and host reference
  ([d23aa60](https://github.com/workletjs/workletjs/commit/d23aa60))
- **module:keyboard-pan:** add KeyboardPan interaction component
  ([810f9b8](https://github.com/workletjs/workletjs/commit/810f9b8))
- **module:keyboard-zoom:** add KeyboardZoom interaction component
  ([980e1e5](https://github.com/workletjs/workletjs/commit/980e1e5))
- **module:link:** add Link interaction component and documentation
  ([36ef44c](https://github.com/workletjs/workletjs/commit/36ef44c))
- **module:modify:** add Modify interaction component
  ([8602e7d](https://github.com/workletjs/workletjs/commit/8602e7d))
- **module:mouse-wheel-zoom:** add MouseWheelZoom interaction component
  ([5d4851f](https://github.com/workletjs/workletjs/commit/5d4851f))
- **module:pinch-rotate:** add PinchRotate interaction component
  ([f612216](https://github.com/workletjs/workletjs/commit/f612216))
- **module:pinch-zoom:** add PinchZoom interaction component
  ([1b1b18a](https://github.com/workletjs/workletjs/commit/1b1b18a))
- **module:pointer:** add Pointer interaction component and documentation
  ([4c44ca8](https://github.com/workletjs/workletjs/commit/4c44ca8))
- **module:select:** add Select interaction component and examples
  ([7ab8766](https://github.com/workletjs/workletjs/commit/7ab8766))
- **module:select:** refactor to use signal for select instance management
  ([3da6eec](https://github.com/workletjs/workletjs/commit/3da6eec))
- **module:snap:** add Snap interaction component
  ([376697a](https://github.com/workletjs/workletjs/commit/376697a))
- **module:translate:** add Translate interaction component
  ([85ea1d9](https://github.com/workletjs/workletjs/commit/85ea1d9))
- **module:vector-source:** refactor to use signal for vector source instance management
  ([97433fb](https://github.com/workletjs/workletjs/commit/97433fb))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

## 0.5.0 (2025-12-09)

### 🚀 Features

- **module:attribution:** add attribution control component
  ([6a2d768](https://github.com/workletjs/workletjs/commit/6a2d768))
- **module:fullscreen:** add fullscreen control component
  ([2f6417b](https://github.com/workletjs/workletjs/commit/2f6417b))
- **module:layer:** enhance LayerHostRef to support OverviewMap control
  ([1393439](https://github.com/workletjs/workletjs/commit/1393439))
- **module:layer-group:** integrate OverviewMap control into LayerGroup functionality
  ([414da5a](https://github.com/workletjs/workletjs/commit/414da5a))
- **module:mouse-position:** add mouse position control component
  ([7f1c2ee](https://github.com/workletjs/workletjs/commit/7f1c2ee))
- **module:overview-map:** add overview map control component
  ([fb231ef](https://github.com/workletjs/workletjs/commit/fb231ef))
- **module:overview-map:** add example component for overview map control
  ([2db4d1a](https://github.com/workletjs/workletjs/commit/2db4d1a))
- **module:rotate:** add Rotate control component and documentation
  ([75796a7](https://github.com/workletjs/workletjs/commit/75796a7))
- **module:zoom:** add Zoom control component with documentation and examples
  ([a66218c](https://github.com/workletjs/workletjs/commit/a66218c))
- **module:zoom-slider:** add ZoomSlider control component with examples and documentation
  ([cb6276f](https://github.com/workletjs/workletjs/commit/cb6276f))
- **module:zoom-to-extent:** add ZoomToExtent control component with examples and documentation
  ([c38ae7f](https://github.com/workletjs/workletjs/commit/c38ae7f))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

## 0.4.0 (2025-12-05)

### 🚀 Features

- **lint:** add lint script to package.json
  ([92dffc2](https://github.com/workletjs/workletjs/commit/92dffc2))
- **module:cluster:** add Cluster source component
  ([4003ab7](https://github.com/workletjs/workletjs/commit/4003ab7))
- **module:cluster:** add clustered features example
  ([7289c7d](https://github.com/workletjs/workletjs/commit/7289c7d))
- **module:graticule-layer:** add Graticule layer component
  ([6017bf1](https://github.com/workletjs/workletjs/commit/6017bf1))
- **module:heatmap-layer:** add HeatmapLayer component
  ([e6be277](https://github.com/workletjs/workletjs/commit/e6be277))
- **module:heatmap-layer:** add examples for heatmap layer
  ([8a039f6](https://github.com/workletjs/workletjs/commit/8a039f6))
- **module:image-vector-layer:** add example for image vector layer
  ([d57912f](https://github.com/workletjs/workletjs/commit/d57912f))
- **module:ogc-vector-tile:** add OGCVectorTile source component
  ([1818ca9](https://github.com/workletjs/workletjs/commit/1818ca9))
- **module:vector-image-layer:** add VectorImageLayer component and documentation
  ([4d25d3d](https://github.com/workletjs/workletjs/commit/4d25d3d))
- **module:vector-layer:** add VectorLayer component and documentation
  ([7592ae7](https://github.com/workletjs/workletjs/commit/7592ae7))
- **module:vector-layer:** add example and update documentation
  ([84c4e3a](https://github.com/workletjs/workletjs/commit/84c4e3a))
- **module:vector-source:** add VectorSource component
  ([f899f20](https://github.com/workletjs/workletjs/commit/f899f20))
- **module:vector-source:** support VectorImageLayer
  ([4a1b0bb](https://github.com/workletjs/workletjs/commit/4a1b0bb))
- **module:vector-source:** extend VectorSourceHostRef to include VectorLayer support
  ([fceb1d3](https://github.com/workletjs/workletjs/commit/fceb1d3))
- **module:vector-source:** add support for WebGLVectorLayer in useVectorSourceHostRef
  ([1c5163d](https://github.com/workletjs/workletjs/commit/1c5163d))
- **module:vector-source:** add support for Cluster source in useVectorSourceHostRef
  ([7f4c5f9](https://github.com/workletjs/workletjs/commit/7f4c5f9))
- **module:vector-tile:** add VectorTileSource component and documentation
  ([ed86545](https://github.com/workletjs/workletjs/commit/ed86545))
- **module:vector-tile-layer:** add VectorTileLayer component and documentation
  ([b2864ad](https://github.com/workletjs/workletjs/commit/b2864ad))
- **module:webgl-vector-layer:** add WebGLVectorLayer component and documentation
  ([653a755](https://github.com/workletjs/workletjs/commit/653a755))
- **module:webgl-vector-layer:** add example component and documentation
  ([cfe3917](https://github.com/workletjs/workletjs/commit/cfe3917))

### 🩹 Fixes

- **docs:** add eslint-disable comments for generated imports
  ([0c46896](https://github.com/workletjs/workletjs/commit/0c46896))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen

## 0.3.0 (2025-12-03)

### 🚀 Features

- **cartodb:** add CartoDB source component and documentation
  ([d50c038](https://github.com/workletjs/workletjs/commit/d50c038))
- **docs:** update Tailwind CSS to V4
  ([e7a21f9](https://github.com/workletjs/workletjs/commit/e7a21f9))
- **docs:** update favicon links to use relative paths
  ([88fe377](https://github.com/workletjs/workletjs/commit/88fe377))
- **docs:** add right arrow SVG icon
  ([b646622](https://github.com/workletjs/workletjs/commit/b646622))
- **docs:** add landing page with hero banner and routing
  ([23ce7ef](https://github.com/workletjs/workletjs/commit/23ce7ef))
- **docs:** refactor app component for landing page detection and styling
  ([f9fc084](https://github.com/workletjs/workletjs/commit/f9fc084))
- **docs:** add ng doc primary color for tailwindcss variables
  ([7b9497a](https://github.com/workletjs/workletjs/commit/7b9497a))
- **docs:** add guide and components pages
  ([9422115](https://github.com/workletjs/workletjs/commit/9422115))
- **docs:** update documention categories
  ([93d0ca6](https://github.com/workletjs/workletjs/commit/93d0ca6))
- **docs:** restructure components routing to include dynamic children routes
  ([39a79df](https://github.com/workletjs/workletjs/commit/39a79df))
- **docs:** add Getting Started guide and update routing for guide component
  ([571c48f](https://github.com/workletjs/workletjs/commit/571c48f))
- **docs:** add ng-doc-heading-font mixin for consistent heading styles
  ([26ba844](https://github.com/workletjs/workletjs/commit/26ba844))
- **docs:** custom ng-doc sidebar ([e42dac9](https://github.com/workletjs/workletjs/commit/e42dac9))
- **docs:** add left arrow SVG icon
  ([a5114fe](https://github.com/workletjs/workletjs/commit/a5114fe))
- **docs:** remove nav and update sidebar structure
  ([9c937dc](https://github.com/workletjs/workletjs/commit/9c937dc))
- **module:bing-maps:** add Bing Maps source component
  ([377ee9e](https://github.com/workletjs/workletjs/commit/377ee9e))
- **module:coordinate:** add Coordinate module with pipes
  ([ebeb038](https://github.com/workletjs/workletjs/commit/ebeb038))
- **module:data-tile-source:** add DataTileSource component
  ([78d9ee0](https://github.com/workletjs/workletjs/commit/78d9ee0))
- **module:geotiff-source:** add GeoTIFF source component
  ([019c166](https://github.com/workletjs/workletjs/commit/019c166))
- **module:google:** add Google source component
  ([cd6b204](https://github.com/workletjs/workletjs/commit/cd6b204))
- **module:iiif:** add IIIF source component
  ([36c05d4](https://github.com/workletjs/workletjs/commit/36c05d4))
- **module:ogc-map-tile:** add OGC Map Tile source component
  ([0bd1410](https://github.com/workletjs/workletjs/commit/0bd1410))
- **module:overlay:** add Overlay component
  ([968af1f](https://github.com/workletjs/workletjs/commit/968af1f))
- **module:proj:** add WolTransform and WolTransformExtent pipes
  ([d28b8ea](https://github.com/workletjs/workletjs/commit/d28b8ea))
- **module:sentinel-hub:** add Sentinel Hub source component
  ([7eacd02](https://github.com/workletjs/workletjs/commit/7eacd02))
- **module:tile-arcgis-rest:** add TileArcGISRest source component
  ([ffbce53](https://github.com/workletjs/workletjs/commit/ffbce53))
- **module:tile-debug:** add TileDebug source component
  ([4a345d2](https://github.com/workletjs/workletjs/commit/4a345d2))
- **module:tile-source:** enhance TileSourceHostRef to support DataTileSource and WebGLTileLayer
  ([f538f2f](https://github.com/workletjs/workletjs/commit/f538f2f))
- **module:tile-wms:** add TileWMS source component
  ([6596cfc](https://github.com/workletjs/workletjs/commit/6596cfc))
- **module:utf-grid:** add UTFGrid source component
  ([14c7337](https://github.com/workletjs/workletjs/commit/14c7337))
- **module:webgl-tile-layer:** add WebGLTileLayer component
  ([86e972d](https://github.com/workletjs/workletjs/commit/86e972d))
- **module:wmts:** add WMTS source component
  ([62c3c79](https://github.com/workletjs/workletjs/commit/62c3c79))
- **stadia-maps:** add Stadia Maps source component and documentation
  ([b849ecc](https://github.com/workletjs/workletjs/commit/b849ecc))
- **styles:** migrate to SCSS and consolidate styles for improved theming
  ([1e15dd7](https://github.com/workletjs/workletjs/commit/1e15dd7))
- **styles:** add Tailwind CSS integration to activate intelliSense
  ([d9dccd2](https://github.com/workletjs/workletjs/commit/d9dccd2))
- **styles:** add ng-doc patch styles for navbar adjustments
  ([4938ebf](https://github.com/workletjs/workletjs/commit/4938ebf))
- **xyz:** add XYZ source component and documentation
  ([06dd95a](https://github.com/workletjs/workletjs/commit/06dd95a))
- **zoomify:** add Zoomify source component and documentation
  ([5412a7e](https://github.com/workletjs/workletjs/commit/5412a7e))

### 🩹 Fixes

- add missing peer dependency for @angular/common
  ([67b2fd5](https://github.com/workletjs/workletjs/commit/67b2fd5))
- remove missing peer dependency for @angular/common
  ([aca45c1](https://github.com/workletjs/workletjs/commit/aca45c1))
- update GitHub token reference for deployment workflow
  ([864c346](https://github.com/workletjs/workletjs/commit/864c346))
- change github token to deploy key in deployment workflow
  ([8a46efb](https://github.com/workletjs/workletjs/commit/8a46efb))
- use personal token deployment workflow
  ([f993496](https://github.com/workletjs/workletjs/commit/f993496))
- update deploy key reference in GitHub Pages deployment workflow
  ([f923027](https://github.com/workletjs/workletjs/commit/f923027))
- add SPA fallback for GitHub Pages support
  ([09e6728](https://github.com/workletjs/workletjs/commit/09e6728))
- update router link for 'Get Started'
  ([c0c59db](https://github.com/workletjs/workletjs/commit/c0c59db))
- **docs:** update customIconsPath to use relative path
  ([3149473](https://github.com/workletjs/workletjs/commit/3149473))
- **docs:** add dark theme stylesheet to project configuration
  ([c778bf5](https://github.com/workletjs/workletjs/commit/c778bf5))
- **docs:** update Tailwind CSS import from @use to @reference
  ([0d0fbe8](https://github.com/workletjs/workletjs/commit/0d0fbe8))
- **docs:** update docsPath to point to the correct directory
  ([6a7d2de](https://github.com/workletjs/workletjs/commit/6a7d2de))
- **docs:** set expanded property to false for category sections
  ([56e327f](https://github.com/workletjs/workletjs/commit/56e327f))
- **fonts:** remove unused Alimama-FangYuanTi-VF-Bold font files
  ([ab3ed6b](https://github.com/workletjs/workletjs/commit/ab3ed6b))
- **module:bing-maps:** ensure disposeRef is called on component destruction
  ([2954449](https://github.com/workletjs/workletjs/commit/2954449))
- **module:data-tile-source:** ensure disposeRef is called on component destruction
  ([70af9ba](https://github.com/workletjs/workletjs/commit/70af9ba))
- **module:geotiff-source:** ensure disposeRef is called on component destruction
  ([3be8db9](https://github.com/workletjs/workletjs/commit/3be8db9))
- **module:image-arcgis-reset:** ensure disposeRef is called on component destruction
  ([18ce621](https://github.com/workletjs/workletjs/commit/18ce621))
- **module:image-map-guide:** ensure disposeRef is called on component destruction
  ([86b841e](https://github.com/workletjs/workletjs/commit/86b841e))
- **module:image-source:** ensure disposeRef is called on component destruction
  ([520b0d9](https://github.com/workletjs/workletjs/commit/520b0d9))
- **module:image-static:** ensure disposeRef is called on component destruction
  ([cb1a00c](https://github.com/workletjs/workletjs/commit/cb1a00c))
- **module:image-tile:** ensure disposeRef is called on component destruction
  ([1b07b26](https://github.com/workletjs/workletjs/commit/1b07b26))
- **module:image-wms:** ensure disposeRef is called on component destruction
  ([798d881](https://github.com/workletjs/workletjs/commit/798d881))
- **module:osm-source:** ensure disposeRef is called on component destruction
  ([af5f2cb](https://github.com/workletjs/workletjs/commit/af5f2cb))
- **module:overlay:** remove unused event parameters
  ([1bf8c6c](https://github.com/workletjs/workletjs/commit/1bf8c6c))
- **module:sentinel-hub:** ensure disposeRef is called on component destruction
  ([0b49327](https://github.com/workletjs/workletjs/commit/0b49327))
- **module:tile-debug:** ensure disposeRef is called on component destruction
  ([d0bacd1](https://github.com/workletjs/workletjs/commit/d0bacd1))
- **module:tile-json:** ensure disposeRef is called on component destruction
  ([52d4fe7](https://github.com/workletjs/workletjs/commit/52d4fe7))
- **module:utf-grid:** ensure disposeRef is called on component destruction
  ([ed8e454](https://github.com/workletjs/workletjs/commit/ed8e454))
- **styles:** set background color to white
  ([7c698de](https://github.com/workletjs/workletjs/commit/7c698de))

### ❤️ Thank You

- Jonnytoshen @Jonnytoshen
- ssping @Jonnytoshen
- 沈同学 @Jonnytoshen

## 0.2.0 (2025-10-17)

### 🚀 Features

- **module:control:** add control module with control host reference
  ([fe8790f](https://github.com/workletjs/workletjs/commit/fe8790f))
- **module:image-arcgis-reset:** add ImageArcGISReset source component
  ([977c5e6](https://github.com/workletjs/workletjs/commit/977c5e6))
- **module:image-arcgis-reset:** integrate DisposeRef for resource cleanup
  ([bd1e878](https://github.com/workletjs/workletjs/commit/bd1e878))
- **module:image-layer:** add ImageLayer component with documentation
  ([ccb0447](https://github.com/workletjs/workletjs/commit/ccb0447))
- **module:image-map-guide:** add ImageMapGuide source component
  ([edfd70b](https://github.com/workletjs/workletjs/commit/edfd70b))
- **module:image-map-guide:** integrate DisposeRef for resource management
  ([9820490](https://github.com/workletjs/workletjs/commit/9820490))
- **module:image-source:** add ImageSource component with examples and documentation
  ([b1492f4](https://github.com/workletjs/workletjs/commit/b1492f4))
- **module:image-source:** enhance useImageSourceHostRef to support raster sources
  ([53bb69f](https://github.com/workletjs/workletjs/commit/53bb69f))
- **module:image-source:** integrate DisposeRef for resource management
  ([f8c84db](https://github.com/workletjs/workletjs/commit/f8c84db))
- **module:image-static:** add ImageStaticSource component
  ([3a2c628](https://github.com/workletjs/workletjs/commit/3a2c628))
- **module:image-static:** integrate DisposeRef for resource cleanup
  ([66fc524](https://github.com/workletjs/workletjs/commit/66fc524))
- **module:image-tile:** add ImageTileSource component
  ([a3ca65f](https://github.com/workletjs/workletjs/commit/a3ca65f))
- **module:image-wms:** add ImageWMS source component
  ([be7895e](https://github.com/workletjs/workletjs/commit/be7895e))
- **module:image-wms:** integrate DisposeRef for resource management
  ([8ed4e58](https://github.com/workletjs/workletjs/commit/8ed4e58))
- **module:osm-source:** add DisposeRef to manage tile source lifecycle
  ([5482fc7](https://github.com/workletjs/workletjs/commit/5482fc7))
- **module:raster:** add RasterSource component with documentation
  ([71382ae](https://github.com/workletjs/workletjs/commit/71382ae))
- **module:scale-line:** add ScaleLine control with examples and documentation
  ([7c6e211](https://github.com/workletjs/workletjs/commit/7c6e211))
- **module:tile-json-source:** integrate DisposeRef for tile source lifecycle management
  ([0d97758](https://github.com/workletjs/workletjs/commit/0d97758))
- **module:tile-source:** enhance useTileSourceHostRef to support raster sources
  ([1928cf5](https://github.com/workletjs/workletjs/commit/1928cf5))

### ❤️ Thank You

- ssping @Jonnytoshen

## 0.1.0 (2025-10-17)

### 🚀 Features

- initial @workletjs/ngx-openlayers lib
  ([beff61c](https://github.com/workletjs/workletjs/commit/beff61c))
- initial docs with ng-doc ([9588d49](https://github.com/workletjs/workletjs/commit/9588d49))
- add LICENSE file with MIT License
  ([9555fc5](https://github.com/workletjs/workletjs/commit/9555fc5))
- **module:core:** add core types and utility functions for ngx-openlayers
  ([9f9254e](https://github.com/workletjs/workletjs/commit/9f9254e))
- **module:layer:** add useLayerHostRef function for layer management
  ([8dae9a7](https://github.com/workletjs/workletjs/commit/8dae9a7))
- **module:layer-group:** add LayerGroup component with documentation
  ([f22d70f](https://github.com/workletjs/workletjs/commit/f22d70f))
- **module:map:** add Map component
  ([ea9b362](https://github.com/workletjs/workletjs/commit/ea9b362))
- **module:osm-source:** add OSMSource component and documentation
  ([cef9eab](https://github.com/workletjs/workletjs/commit/cef9eab))
- **module:proj:** add wolFromLonLat and wolToLonLat pipes for proj module
  ([c297ff7](https://github.com/workletjs/workletjs/commit/c297ff7))
- **module:tile-json-source:** add TileJSON source component and documentation
  ([6385cf4](https://github.com/workletjs/workletjs/commit/6385cf4))
- **module:tile-layer:** add TileLayer component with documentation
  ([503fbe3](https://github.com/workletjs/workletjs/commit/503fbe3))
- **module:tile-source:** add useTileSourceHostRef function
  ([6274a1a](https://github.com/workletjs/workletjs/commit/6274a1a))
- **module:view:** add View component with docs
  ([ba644d2](https://github.com/workletjs/workletjs/commit/ba644d2))

### 🩹 Fixes

- update path mapping for @workletjs/ngx-openlayers in tsconfig
  ([29f8648](https://github.com/workletjs/workletjs/commit/29f8648))
- **module:map:** update entryFile in ng-package.json to public-api.ts
  ([244f378](https://github.com/workletjs/workletjs/commit/244f378))
- **osm-source:** correct import path for useTileSourceHostRef
  ([837cb18](https://github.com/workletjs/workletjs/commit/837cb18))

### ❤️ Thank You

- ssping @Jonnytoshen
- 沈同学 @Jonnytoshen
