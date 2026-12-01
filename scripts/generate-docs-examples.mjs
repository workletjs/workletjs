import matter from 'gray-matter';
import { marked } from 'marked';
import { globSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import nunjucks from 'nunjucks';
import ts from 'typescript';

const componentsDirectory = 'packages/ngx-openlayers';
const outputDirectory = '.cache/docs-examples';
const descriptions = new Map();

function nameOf(property) {
  const { name } = property;
  if (name && (ts.isIdentifier(name) || ts.isStringLiteral(name))) {
    return name.text;
  }
}

function valueOf(object, name) {
  const property = object.properties.find((item) => nameOf(item) === name);
  if (property && ts.isPropertyAssignment(property)) {
    return property.initializer;
  }
  if (property && ts.isShorthandPropertyAssignment(property)) {
    return property.name;
  }
}

function readDescription(file) {
  if (descriptions.has(file)) {
    return descriptions.get(file);
  }

  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
  let declaration = source.statements.find(ts.isExportAssignment)?.expression;
  if (declaration && ts.isIdentifier(declaration)) {
    const name = declaration.text;
    declaration = source.statements
      .filter(ts.isVariableStatement)
      .flatMap((statement) => statement.declarationList.declarations)
      .find((item) => ts.isIdentifier(item.name) && item.name.text === name)?.initializer;
  }
  if (!declaration || !ts.isObjectLiteralExpression(declaration)) {
    throw new Error(`${file}: expected an NgDoc object as the default export`);
  }
  const description = { file, source, declaration };
  descriptions.set(file, description);
  return description;
}

function literalString(node, file, field) {
  if (node && ts.isStringLiteralLike(node)) {
    return node.text;
  }
  throw new Error(`${file}: expected a string for NgDoc ${field}`);
}

function componentRoute({ file, source, declaration }, visited = new Set()) {
  if (visited.has(file)) {
    throw new Error(`${file}: circular NgDoc category`);
  }
  visited.add(file);
  let route = valueOf(declaration, 'route');
  if (route && ts.isObjectLiteralExpression(route)) {
    route = valueOf(route, 'path');
  }
  const segments = route
    ? literalString(route, file, 'route').split('/').filter(Boolean)
    : [basename(dirname(file))];
  const category = valueOf(declaration, 'category');
  if (category) {
    const categoryImport =
      ts.isIdentifier(category) &&
      source.statements
        .filter(ts.isImportDeclaration)
        .find((item) => item.importClause?.name?.text === category.text);
    if (!categoryImport) {
      throw new Error(`${file}: expected an imported NgDoc category`);
    }
    const importPath = literalString(categoryImport.moduleSpecifier, file, 'category import');
    const categoryPath = resolve(
      dirname(file),
      importPath.endsWith('.ts') ? importPath : importPath + '.ts',
    );
    segments.unshift(...componentRoute(readDescription(categoryPath), visited));
  }
  return segments;
}

const { nodes, parser } = nunjucks;
const ngDocIndex = {
  tags: ['index'],
  parse(template) {
    template.nextToken();
    template.parseSignature(null, true);
    template.advanceAfterBlockEnd('index');
    const body = template.parseUntilBlocks('endindex');
    template.advanceAfterBlockEnd();
    return body;
  },
};

function unwrapGroup(node) {
  while (node instanceof nodes.Group && node.children.length === 1) {
    [node] = node.children;
  }
  return node;
}

function templatePropertyName({ key }) {
  if (
    (key instanceof nodes.Symbol || key instanceof nodes.Literal) &&
    typeof key.value === 'string'
  ) {
    return key.value;
  }
}

function readStaticInput(node, location) {
  if (
    node instanceof nodes.Literal &&
    (node.value === null ||
      typeof node.value === 'string' ||
      typeof node.value === 'boolean' ||
      Number.isFinite(node.value))
  ) {
    return node.value;
  }
  if (node instanceof nodes.Neg && Number.isFinite(node.target.value)) {
    return -node.target.value;
  }
  if (node instanceof nodes.Array) {
    return node.children.map((element) => readStaticInput(element, location));
  }
  if (node instanceof nodes.Dict) {
    return Object.fromEntries(
      node.children.map((property) => {
        const name = templatePropertyName(property);
        if (name === undefined || name === '__proto__') {
          throw new Error(`${location}: demo inputs require static property names and values`);
        }
        return [name, readStaticInput(property.value, location)];
      }),
    );
  }
  throw new Error(`${location}: demo inputs require static objects, arrays and literal values`);
}

function readDemoInputs(options, location) {
  if (!options) return;
  if (
    !(options instanceof nodes.Dict) ||
    options.children.some((property) => templatePropertyName(property) === undefined)
  ) {
    throw new Error(`${location}: demo options must be an object with static property names`);
  }

  const inputs = options.children.findLast(
    (property) => templatePropertyName(property) === 'inputs',
  )?.value;
  if (!inputs) return;
  if (!(inputs instanceof nodes.Dict)) {
    throw new Error(`${location}: demo inputs must be a static object`);
  }
  return readStaticInput(inputs, location);
}

function isDemoCall({ name }) {
  const lookup = unwrapGroup(name);
  if (!(lookup instanceof nodes.LookupVal)) return false;
  const target = unwrapGroup(lookup.target);
  const property = unwrapGroup(lookup.val);
  return (
    target instanceof nodes.Symbol &&
    target.value === 'NgDocActions' &&
    property instanceof nodes.Literal &&
    property.value === 'demo'
  );
}

function findPublishedCalls(content, file) {
  let template;
  try {
    template = parser.parse(content, [ngDocIndex]);
  } catch (error) {
    throw new Error(`${file}: ${error.message}`, { cause: error });
  }

  // Use the template parser's text so comments and whitespace control cannot change how Marked
  // classifies an output. A placeholder associates each visible action with its source line.
  const outputs = [];
  const placeholder = /\uE000(\d+)\uE001/g;
  const markdown = template
    .findAll(nodes.Output)
    .map((output) => {
      const [expression] = output.children;
      if (expression instanceof nodes.TemplateData) return expression.value;
      const demos = output.findAll(nodes.FunCall).filter(isDemoCall);
      if (!demos.length) return '';
      const index = outputs.push({ line: output.lineno, demos }) - 1;
      return `\uE000${index}\uE001`;
    })
    .join('');

  const published = [];
  let heading;
  marked.walkTokens(marked.lexer(markdown), (token) => {
    if (token.type === 'heading') heading = token.text.replace(placeholder, '');
    if (token.type === 'text' && token.tokens) return;
    if (token.type !== 'text' && token.type !== 'html') return;
    const text = token.raw.replace(/<!--[\s\S]*?(?:-->|$)/g, '');
    for (const [, index] of text.matchAll(placeholder)) {
      const { line, demos } = outputs[Number(index)];
      for (const demo of demos) {
        published.push({ heading, line, args: demo.args.children });
      }
    }
  });
  return published;
}

function readExamples(file) {
  const markdown = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  // NgDoc renders the content after front matter. Keep original line numbers for diagnostics.
  const { content } = matter(markdown);
  const lines = content.split('\n');
  const lineOffset = markdown.split('\n').length - lines.length;
  const usedMarkers = new Set();

  return findPublishedCalls(content, file).map(({ heading, line, args }) => {
    const location = `${file}:${line + lineOffset + 1}`;
    const [name, options] = args.map(unwrapGroup);
    if (!(name instanceof nodes.Literal) || typeof name.value !== 'string') {
      throw new Error(`${location}: NgDocActions.demo requires a literal demo name`);
    }
    const demoKey = name.value;
    let markerLine = line - 1;
    while (markerLine >= 0 && !lines[markerLine].trim()) markerLine--;
    const marker = /^\s*<!--\s*example-id:\s*(\S+?)\s*-->\s*$/.exec(lines[markerLine]);
    if (!marker || usedMarkers.has(markerLine)) {
      throw new Error(`${location}: missing example-id for ${demoKey}`);
    }
    usedMarkers.add(markerLine);
    const id = marker[1];
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      throw new Error(`${location}: invalid example-id "${id}" for ${demoKey}`);
    }
    if (!heading) {
      throw new Error(`${location}: missing example heading for ${demoKey}`);
    }
    const inputs = readDemoInputs(options, location);
    return { id, title: heading, demoKey, inputs, location };
  });
}

function discoverExamples() {
  const catalog = [];
  const pages = new Map();
  const locations = new Map();
  const pagePaths = globSync('**/ng-doc.page.ts', {
    cwd: componentsDirectory,
    exclude: ['**/node_modules', '**/dist'],
  }).sort();

  for (const pagePath of pagePaths) {
    const page = readDescription(resolve(componentsDirectory, pagePath));
    const route = componentRoute(page);
    if (route[0] !== 'components') {
      continue;
    }
    const { file, declaration } = page;
    const markdown = valueOf(declaration, 'mdFile');
    const markdownFiles =
      markdown && ts.isArrayLiteralExpression(markdown) ? markdown.elements : [markdown];
    const demos = valueOf(declaration, 'demos');
    const registered = new Set(
      demos && ts.isObjectLiteralExpression(demos) ? demos.properties.map(nameOf) : [],
    );

    for (const markdownFile of markdownFiles) {
      const markdownPath = resolve(dirname(file), literalString(markdownFile, file, 'mdFile'));
      for (const { id, title, demoKey, inputs, location } of readExamples(markdownPath)) {
        if (!registered.has(demoKey)) {
          throw new Error(`${location}: ${demoKey} is not registered in ${file}`);
        }
        const previous = locations.get(id);
        if (previous) {
          throw new Error(
            `${location}: duplicate example-id "${id}" for ${demoKey} (first used at ${previous})`,
          );
        }
        locations.set(id, location);
        const routePath = '/' + route.join('/');
        const componentTitle = literalString(valueOf(declaration, 'title'), file, 'title');
        catalog.push({ id, title, componentTitle, componentRoute: routePath, demoKey, inputs });
        pages.set(routePath, { file, pagePath });
      }
    }
  }
  return { catalog, pages };
}

function loaderModule(pages, assetsRoot) {
  const entries = [...pages].map(([route, { file, pagePath }]) => {
    const pageModule = relative(outputDirectory, file).split(sep).join('/').replace(/\.ts$/, '');
    const assetsModule = [assetsRoot, dirname(pagePath), 'demo-assets']
      .filter((part) => part !== '.')
      .join('/')
      .split(sep)
      .join('/');
    return `  ${JSON.stringify(route)}: async () => {
    const [page, assets] = await Promise.all([
      import(${JSON.stringify(pageModule)}),
      import(${JSON.stringify(assetsModule)}),
    ]);
    return { page: page.default, demoAssets: assets.default };
  },`;
  });
  return `import type { NgDocDemoAssets } from '@ng-doc/app';
import type { NgDocPage } from '@ng-doc/core';

export const EXAMPLE_LOADERS: Record<
  string,
  () => Promise<{ page: NgDocPage; demoAssets: NgDocDemoAssets }>
> = {
${entries.join('\n')}
};
`;
}

function writeOutput(file, source) {
  const target = join(outputDirectory, file);
  const temporary = `${target}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, '// Generated by generate-docs-examples.mjs.\n' + source);
    renameSync(temporary, target);
  } finally {
    rmSync(temporary, { force: true });
  }
}

try {
  const { catalog, pages } = discoverExamples();
  const assetRoot = '@ng-doc/generated/guides';
  mkdirSync(outputDirectory, { recursive: true });
  writeOutput(
    'catalog.ts',
    `export const EXAMPLE_CATALOG = ${JSON.stringify(catalog, null, 2)} as const;\n`,
  );
  writeOutput('loaders.vite.ts', loaderModule(pages, assetRoot));
  writeOutput('loaders.legacy.ts', loaderModule(pages, `${assetRoot}/${componentsDirectory}`));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
