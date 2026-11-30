export interface ExampleCatalogEntry {
  readonly id: string;
  readonly title: string;
  readonly componentTitle: string;
  readonly componentRoute: string;
  readonly demoKey: string;
  readonly inputs?: Record<string, unknown>;
}
