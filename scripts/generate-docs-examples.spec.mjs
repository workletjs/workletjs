import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const generatorPath = fileURLToPath(new URL('./generate-docs-examples.mjs', import.meta.url));

function fixture(t) {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'docs-examples-')));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));

  function write(path, content) {
    const absolutePath = join(cwd, path);
    mkdirSync(dirname(absolutePath), { recursive: true });
    writeFileSync(absolutePath, content);
  }

  write(
    'tsconfig.base.json',
    JSON.stringify({
      compilerOptions: {
        baseUrl: '.',
        module: 'preserve',
        moduleResolution: 'bundler',
        paths: { '@workletjs/ngx-openlayers/*': ['packages/ngx-openlayers/*'] },
      },
    }),
  );
  write(
    'apps/docs/tsconfig.app.json',
    JSON.stringify({
      extends: '../../tsconfig.base.json',
      include: ['../../packages/ngx-openlayers/**/ng-doc.page.ts'],
    }),
  );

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
    async detail(engine, id) {
      const fixtureUrl = pathToFileURL(cwd + '/').href;
      const assetsDirectory = engine === 'vite' ? 'ng-doc/docs' : 'ng-doc-legacy/ng-doc/docs';
      const hooks = registerHooks({
        resolve(specifier, context, next) {
          if (!context.parentURL?.startsWith(fixtureUrl)) return next(specifier, context);
          if (specifier === '@angular/core') {
            return {
              url: 'data:text/javascript,export const Component = () => (target) => target;',
              shortCircuit: true,
            };
          }
          if (specifier.startsWith('@ng-doc/generated/')) {
            const asset = specifier.slice('@ng-doc/generated/'.length);
            return next(pathToFileURL(join(cwd, assetsDirectory, asset + '.ts')).href, context);
          }
          if (specifier.startsWith('.') && !specifier.endsWith('.ts')) {
            return next(specifier + '.ts', context);
          }
          return next(specifier, context);
        },
        load(url, context, next) {
          if (!url.startsWith(fixtureUrl) || !url.endsWith('/examples/demo.component.ts')) {
            return next(url, context);
          }
          return {
            format: 'module',
            shortCircuit: true,
            source: ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
              compilerOptions: {
                experimentalDecorators: true,
                module: ts.ModuleKind.ESNext,
                target: ts.ScriptTarget.ES2022,
              },
            }).outputText,
          };
        },
      });
      try {
        const url = pathToFileURL(join(cwd, '.cache/docs-examples', 'loaders.' + engine + '.ts'));
        const { EXAMPLE_LOADERS } = await import(url.href);
        return await EXAMPLE_LOADERS[id]();
      } finally {
        hooks.deregister();
      }
    },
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
    className = 'WolTileExampleComponent',
    demoKey = className,
    demoImport = './examples',
    selector = 'wol-local-tiles-example',
    markdown = `### Local tiles

Load **city** tiles with \`view\`.

{{ NgDocActions.demo("${demoKey}") }}
`,
  } = {},
) {
  const page = `packages/ngx-openlayers/${directory}`;
  project.write(
    `${page}/ng-doc.page.ts`,
    `import category from '../../ng-doc/layers/ng-doc.category';
import { PublishedDemo } from '${demoImport}';
const page = {
  title: '${componentTitle}',
  category,
  route: '${route}',
  mdFile: './docs/usage.md',
  demos: { ${demoKey}: PublishedDemo },
};
export default page;`,
  );
  project.write(`${page}/examples/index.ts`, `export * from './public-api';`);
  project.write(
    `${page}/examples/public-api.ts`,
    `export { ${className} as PublishedDemo } from './demo.component';`,
  );
  project.write(
    `${page}/examples/demo.component.ts`,
    `import { Component as AngularComponent } from '@angular/core';
@AngularComponent({ ${selector ? `selector: ${JSON.stringify(selector)},` : ''} template: '' })
export class ${className} {}`,
  );
  project.write(`${page}/docs/usage.md`, markdown);
}

test('a published component example exposes its selector and plain-text summary', async (t) => {
  const project = fixture(t);
  addPage(project);

  const result = project.generate();

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(await project.catalog(), [
    {
      id: 'wol-local-tiles-example',
      title: 'Local tiles',
      summary: 'Load city tiles with view.',
      componentTitle: 'Tile layer',
      componentRoute: '/components/layers/map-tiles',
    },
  ]);
});

test('only rendered Nunjucks branches and invoked macros publish examples', async (t) => {
  const project = fixture(t);
  addPage(project, {
    markdown: `{% macro unused() %}{{ NgDocActions.demo('UnusedDemo') }}{% endmacro %}
{% macro published() %}{{ NgDocActions.demo('WolTileExampleComponent') }}{% endmacro %}
{% if false %}
### Hidden tiles

This example is not published. {{ NgDocActions.demo('HiddenDemo') }}
{% else %}
### Local tiles

Load city tiles. {{ published() }}
{% endif %}
`,
  });

  const result = project.generate();

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    (await project.catalog()).map(({ id, title, summary }) => ({ id, title, summary })),
    [{ id: 'wol-local-tiles-example', title: 'Local tiles', summary: 'Load city tiles.' }],
  );
});

test('page metadata is available to Nunjucks publication conditions', async (t) => {
  const project = fixture(t);
  addPage(project, {
    markdown: `{% if NgDocPage.title == 'Tile layer' and NgDocPage.route == 'map-tiles' and NgDocPage.mdFile == './docs/usage.md' %}
### Local tiles

Load city tiles with {{ NgDocPage.title }}.

{{ NgDocActions.demo('WolTileExampleComponent') }}
{% endif %}
`,
  });

  const result = project.generate();

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    (await project.catalog()).map(({ id, summary }) => ({ id, summary })),
    [{ id: 'wol-local-tiles-example', summary: 'Load city tiles with Tile layer.' }],
  );
});

test('a registered demo can be imported through the docs workspace path alias', async (t) => {
  const project = fixture(t);
  addPage(project, { demoImport: '@workletjs/ngx-openlayers/layer/tile/examples' });

  const result = project.generate();

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    (await project.catalog()).map(({ id }) => id),
    ['wol-local-tiles-example'],
  );
});

test('a detail loads its component, complete description, inputs and NgDoc sources in both engines', async (t) => {
  const project = fixture(t);
  addPage(project, {
    markdown: `---
keyword: TileLayer
---

### **Inland** tiles

Check [the map](/components/general/map) for the \`zoom\` option. {{- NgDocActions.demo('WolTileExampleComponent', { inputs: { zoom: 3 } }) }}

Configure your tiles:

- Choose the [tile URL](https://example.test/tiles).
- See [the usage section](#usage).

~~~html
{{ NgDocActions.demo("IllustrativeCodeOnly") }}
~~~
`,
  });

  const viteAssets =
    "export default { WolTileExampleComponent: [{ title: 'TypeScript', code: 'vite' }] };";
  const legacyAssets =
    "export default { WolTileExampleComponent: [{ title: 'TypeScript', code: 'legacy' }] };";
  project.write('ng-doc/docs/guides/layer/tile/demo-assets.ts', viteAssets);
  project.write(
    'ng-doc-legacy/ng-doc/docs/guides/packages/ngx-openlayers/layer/tile/demo-assets.ts',
    legacyAssets,
  );

  const result = project.generate();
  assert.equal(result.status, 0, result.stderr);
  const [entry] = await project.catalog();
  assert.equal(entry.title, 'Inland tiles');
  assert.equal(entry.summary, 'Check the map for the zoom option.');

  for (const engine of ['vite', 'legacy']) {
    const detail = await project.detail(engine, entry.id);
    assert.equal(detail.component.name, 'WolTileExampleComponent');
    assert.deepEqual(detail.inputs, { zoom: 3 });
    assert.deepEqual(detail.sources, [{ title: 'TypeScript', code: engine }]);
    assert.match(detail.descriptionHtml, /<a href="components\/general\/map">the map<\/a>/);
    assert.match(detail.descriptionHtml, /<code>zoom<\/code>/);
    assert.match(detail.descriptionHtml, /<ul>/);
    assert.match(detail.descriptionHtml, /href="https:\/\/example.test\/tiles"/);
    assert.match(detail.descriptionHtml, /href="components\/layers\/map-tiles#usage"/);
  }
});

test('the selector address stays stable when an example moves and its title and class change', async (t) => {
  const project = fixture(t);
  addPage(project);
  assert.equal(project.generate().status, 0);
  const [original] = await project.catalog();

  project.remove('packages/ngx-openlayers/layer/tile');
  addPage(project, {
    directory: 'layer/raster',
    route: 'raster-tiles',
    className: 'WolRasterExampleComponent',
    markdown: `### Renamed raster tiles

Render the raster tiles.

{{ NgDocActions.demo('WolRasterExampleComponent') }}
`,
  });
  const result = project.generate();
  assert.equal(result.status, 0, result.stderr);
  const [moved] = await project.catalog();
  assert.equal(moved.id, original.id);
  assert.equal(moved.title, 'Renamed raster tiles');
  assert.equal(moved.componentRoute, '/components/layers/raster-tiles');

  project.remove('packages/ngx-openlayers/layer/raster');
  assert.equal(project.generate().status, 0);
  assert.deepEqual(await project.catalog(), []);
});

test('duplicate selectors report both published calls', (t) => {
  const project = fixture(t);
  addPage(project);
  addPage(project, { directory: 'layer/grid', route: 'grid' });

  const result = project.generate();
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /layer\/tile\/docs\/usage\.md:5: duplicate Angular selector "wol-local-tiles-example"/,
  );
  assert.match(result.stderr, /first used at .*layer\/grid\/docs\/usage\.md:5/);
});

test('missing or invalid selectors report the published call location', async (t) => {
  for (const [selector, diagnostic] of [
    [null, 'missing'],
    ['[tile], app-tile', 'invalid'],
  ]) {
    await t.test(diagnostic, (t) => {
      const project = fixture(t);
      addPage(project, { selector });
      const result = project.generate();
      assert.equal(result.status, 1);
      assert.match(
        result.stderr,
        new RegExp(`layer/tile/docs/usage\\.md:5: ${diagnostic} Angular selector`),
      );
    });
  }
});

test('an unregistered demo reports the Markdown and page declaration', (t) => {
  const project = fixture(t);
  addPage(project, {
    markdown: `### Unknown tiles

Explore the tiles. {{ NgDocActions.demo("WolMissingExampleComponent") }}
`,
  });

  const result = project.generate();
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /layer\/tile\/docs\/usage\.md:3: WolMissingExampleComponent is not registered in .*layer\/tile\/ng-doc\.page\.ts/,
  );
});
