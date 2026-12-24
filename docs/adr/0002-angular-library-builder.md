# 库打包使用 Angular library builder

Angular 22.3 / Nx 24.2.1 将 `@nx/angular:package` 与 ng-packagr 弃用，库因此改用
`@nx/angular:library`（底层为 `@angular/build:library`）构建发布包，要求 Angular
≥22.3。94 个入口只以库 `package.json` 的 `exports` 为来源，不再维护
`ng-package.json`；保留的对外契约是现有公开子路径导入、发布元数据与 schematics 组装，内部文件布局允许随 builder 改变。继续使用已弃用但成熟的 ng-packagr 虽能保留现有配置，但会积累升级风险；新 builder 由 Angular/Nx 提供并受支持，代价是入口声明迁回 package
manifest，且构建行为由首方实现决定。
