import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const generatorPath = fileURLToPath(new URL('./generate-docs-examples.mjs', import.meta.url));

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'docs-examples-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));

  function write(path, content) {
    const absolutePath = join(cwd, path);
    mkdirSync(dirname(absolutePath), { recursive: true });
    writeFileSync(absolutePath, content);
  }

  write(
    'packages/ngx-openlayers/ng-doc/ng-doc.category.ts',
    `const category = { title: 'Components', route: 'components' };
export default category;`,
  );
  write(
    'packages/ngx-openlayers/ng-doc/layers/ng-doc.category.ts',
    `import parent from '../ng-doc.category';
const category = { title: 'Layers', route: 'layers', category: parent };
export default category;`,
  );

  let revision = 0;
  return {
    write,
    remove: (path) => rmSync(join(cwd, path), { recursive: true }),
    generate: () => spawnSync(process.execPath, [generatorPath], { cwd, encoding: 'utf8' }),
    async catalog() {
      const url = pathToFileURL(join(cwd, '.cache/docs-examples/catalog.ts'));
      url.searchParams.set('revision', String(revision++));
      return (await import(url.href)).EXAMPLE_CATALOG;
    },
  };
}

function addPage(
  project,
  {
    directory = 'layer/tile',
    route = 'map-tiles',
    componentTitle = 'Tile layer',
    demoKey = 'WolTileExampleComponent',
    markdown = `### Local tiles

<!-- example-id: local-tiles -->
{{ NgDocActions.demo("${demoKey}") }}
`,
  } = {},
) {
  const page = `packages/ngx-openlayers/${directory}`;
  project.write(
    `${page}/ng-doc.page.ts`,
    `import category from '../../ng-doc/layers/ng-doc.category';
import { ${demoKey} } from './examples';
const page = {
  title: '${componentTitle}',
  category,
  route: '${route}',
  mdFile: './docs/usage.md',
  demos: { ${demoKey} },
};
export default page;`,
  );
  project.write(`${page}/docs/usage.md`, markdown);
}

test('the generated catalog exposes the published example and its component document', async (t) => {
  const project = fixture(t);
  addPage(project);

  const result = project.generate();

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(await project.catalog(), [
    {
      id: 'local-tiles',
      title: 'Local tiles',
      componentTitle: 'Tile layer',
      componentRoute: '/components/layers/map-tiles',
      demoKey: 'WolTileExampleComponent',
    },
  ]);
});

test('separate examples retain the literal inputs of each published demo call', async (t) => {
  const project = fixture(t);
  addPage(project, {
    markdown: `### City tiles

<!-- example-id: city-tiles -->
{{
  NgDocActions.demo('WolTileExampleComponent', {
    expanded: true,
    inputs: {
      center: [1, -2.5], enabled: false, label: 'City ) }} tiles',
      settings: { minZoom: 0, 'fallback': null }
    }
  })
}}

### County tiles

<!-- example-id: county-tiles -->
{{ NgDocActions.demo("WolTileExampleComponent", { inputs: { center: [3, 4], enabled: true } }) }}
`,
  });

  const result = project.generate();

  assert.equal(result.status, 0, result.stderr);
  const [city, county] = await project.catalog();
  assert.equal(city.id, 'city-tiles');
  assert.deepEqual(city.inputs, {
    center: [1, -2.5],
    enabled: false,
    label: 'City ) }} tiles',
    settings: { minZoom: 0, fallback: null },
  });
  assert.equal(county.id, 'county-tiles');
  assert.deepEqual(county.inputs, { center: [3, 4], enabled: true });
});

test('dynamic input values report the location of their published demo call', (t) => {
  const project = fixture(t);
  addPage(project, {
    markdown: `### Local tiles

<!-- example-id: local-tiles -->
{{ NgDocActions.demo("WolTileExampleComponent", { inputs: { zoom: initialZoom } }) }}
`,
  });

  const result = project.generate();

  assert.equal(result.status, 1);
  assert.match(result.stderr, /layer\/tile\/docs\/usage\.md:4: .*inputs.*static/i);
});

test('a component example keeps its ID when moved and renamed, then leaves the catalog on removal', async (t) => {
  const project = fixture(t);
  addPage(project);
  let result = project.generate();
  assert.equal(result.status, 0, result.stderr);
  assert.equal((await project.catalog())[0].id, 'local-tiles');

  project.remove('packages/ngx-openlayers/layer/tile');
  addPage(project, {
    directory: 'layer/renamed',
    route: 'raster',
    demoKey: 'WolRenamedComponent',
    markdown: `## Raster tiles

<!-- example-id: local-tiles -->
{{
  NgDocActions.demo('WolRenamedComponent')
}}
`,
  });
  result = project.generate();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(await project.catalog(), [
    {
      id: 'local-tiles',
      title: 'Raster tiles',
      componentTitle: 'Tile layer',
      componentRoute: '/components/layers/raster',
      demoKey: 'WolRenamedComponent',
    },
  ]);

  project.remove('packages/ngx-openlayers/layer/renamed');
  result = project.generate();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(await project.catalog(), []);
});

test('each published call needs its own example ID', (t) => {
  const project = fixture(t);
  addPage(project, {
    markdown: `## Adding an example

<!-- example-id: demo-from-the-snippet -->
~~~md
{{ NgDocActions.demo("WolCodeSnippet") }}
~~~

{{ NgDocActions.demo("WolTileExampleComponent") }}
`,
  });

  const result = project.generate();

  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /layer\/tile\/docs\/usage\.md:8: missing example-id for WolTileExampleComponent/,
  );
});

test('duplicate IDs report both published locations', (t) => {
  const project = fixture(t);
  addPage(project);
  addPage(project, { directory: 'layer/grid', route: 'grid' });

  const result = project.generate();

  assert.equal(result.status, 1);
  assert.match(result.stderr, /layer\/tile\/docs\/usage\.md:4: duplicate example-id "local-tiles"/);
  assert.match(result.stderr, /first used at .*layer\/grid\/docs\/usage\.md:4/);
});

test('an unknown demo points the author to the Markdown and the page declaration', (t) => {
  const project = fixture(t);
  addPage(project, {
    markdown: `### Local tiles

<!-- example-id: local-tiles -->
{{ NgDocActions.demo("WolMissingExampleComponent") }}
`,
  });

  const result = project.generate();

  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /layer\/tile\/docs\/usage\.md:4: WolMissingExampleComponent is not registered in .*layer\/tile\/ng-doc\.page\.ts/,
  );
});
