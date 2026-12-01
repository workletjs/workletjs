import { decodeHTML } from 'entities';
import matter from 'gray-matter';
import { Parser, TextRenderer, marked } from 'marked';
import { globSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { compileFunction } from 'node:vm';
import nunjucks from 'nunjucks';
import ts from 'typescript';

const componentsDirectory = 'packages/ngx-openlayers';
const outputDirectory = '.cache/docs-examples';
const pageDeclarations = new Map();
const demoMarker = /\uE000(\d+)\uE001/g;
const detailTypes = '../../apps/docs/src/app/pages/examples/example-data';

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

function readPageDeclaration(program, file) {
  if (pageDeclarations.has(file)) {
    return pageDeclarations.get(file);
  }

  const source = program.getSourceFile(file);
  if (!source) {
    throw new Error(`Could not resolve NgDoc declaration ${file}`);
  }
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
  const page = { file, source, declaration };
  pageDeclarations.set(file, page);
  return page;
}

function literalString(node, file, field) {
  if (node && ts.isStringLiteralLike(node)) {
    return node.text;
  }
  throw new Error(`${file}: expected a string for NgDoc ${field}`);
}

function componentRoute(program, { file, source, declaration }, visited = new Set()) {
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
    segments.unshift(
      ...componentRoute(program, readPageDeclaration(program, categoryPath), visited),
    );
  }
  return segments;
}

const { compiler, Environment, nodes, parser, Template } = nunjucks;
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

class CatalogCompiler extends compiler.Compiler {
  calls = [];

  compileFunCall(call, frame) {
    if (!isDemoCall(call)) {
      super.compileFunCall(call, frame);
      return;
    }

    // Let Nunjucks decide where each call renders while retaining its source location.
    const index = this.calls.push({ line: call.lineno, args: call.args.children }) - 1;
    this.compileLiteral(new nodes.Literal(call.lineno, call.colno, `\uE000${index}\uE001`), frame);
  }
}

const templateEnvironment = new Environment([], { autoescape: false });
const omitMarkup = () => '';
const templateActions = {
  NgDocActions: { demoPane: omitMarkup, playground: omitMarkup },
  NgDocApi: { api: omitMarkup, details: omitMarkup },
  JSDoc: { description: omitMarkup, tag: omitMarkup, tags: omitMarkup, hasTag: omitMarkup },
};

const inlineParser = new Parser();
const plainTextRenderer = new TextRenderer();
plainTextRenderer.html = () => '';
plainTextRenderer.br = () => ' ';

function plainText(token) {
  return decodeHTML(inlineParser.parseInline(token.tokens, plainTextRenderer))
    .replace(demoMarker, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function publishedSections(content, file, ngDocPage) {
  const catalogCompiler = new CatalogCompiler(file);
  let markdown;
  try {
    catalogCompiler.compile(parser.parse(content, [ngDocIndex]));
    const obj = compileFunction(catalogCompiler.getCode(), [], { filename: file })();
    markdown = new Template({ type: 'code', obj }, templateEnvironment, file).render({
      ...templateActions,
      NgDocPage: ngDocPage,
    });
  } catch (error) {
    throw new Error(`${file}: ${error.message}`, { cause: error });
  }

  const sections = [{ heading: undefined, blocks: [], calls: [] }];
  for (const block of marked.lexer(markdown)) {
    if (block.type === 'heading') {
      sections.push({ heading: plainText(block), blocks: [], calls: [] });
    }
    const section = sections.at(-1);
    if (block.type !== 'heading') section.blocks.push(block);
    marked.walkTokens([block], (token) => {
      if (token.type === 'text' && token.tokens) return;
      if (token.type !== 'text' && token.type !== 'html') return;
      const rendered = token.raw.replace(/<!--[\s\S]*?(?:-->|$)/g, '');
      for (const [, index] of rendered.matchAll(demoMarker)) {
        section.calls.push(catalogCompiler.calls[Number(index)]);
      }
    });
  }
  return sections.filter(({ calls }) => calls.length);
}

function readExamples(file, componentRoute, ngDocPage) {
  const markdown = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const { content } = matter(markdown);
  const lineOffset = markdown.split('\n').length - content.split('\n').length;

  return publishedSections(content, file, ngDocPage).flatMap(({ heading, blocks, calls }) => {
    const summary = blocks
      .filter((block) => block.type === 'paragraph')
      .map(plainText)
      .find(Boolean);
    marked.walkTokens(blocks, (token) => {
      if (token.type !== 'link') return;
      if (token.href.startsWith('#')) {
        token.href = componentRoute.slice(1) + token.href;
      } else if (/^\/(?!\/)/.test(token.href)) {
        token.href = token.href.slice(1) || './';
      }
    });
    const descriptionHtml = marked
      .parser(blocks)
      .replace(demoMarker, '')
      .replace(/<p>\s*<\/p>\n?/g, '')
      .trim();

    return calls.map(({ line, args }) => {
      const location = `${file}:${line + lineOffset + 1}`;
      const [name, options] = args.map(unwrapGroup);
      if (!(name instanceof nodes.Literal) || typeof name.value !== 'string') {
        throw new Error(`${location}: NgDocActions.demo requires a literal demo name`);
      }
      const demoKey = name.value;
      if (!heading || !summary) {
        throw new Error(`${location}: ${demoKey} needs an example heading and description`);
      }
      return {
        title: heading,
        summary,
        descriptionHtml,
        demoKey,
        inputs: readDemoInputs(options, location),
        location,
      };
    });
  });
}

function followAlias(checker, symbol) {
  return symbol?.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

function isComponentDecorator(checker, decorator) {
  if (!ts.isCallExpression(decorator.expression)) return false;
  const target = decorator.expression.expression;
  if (ts.isIdentifier(target)) {
    const declaration = checker.getSymbolAtLocation(target)?.declarations?.[0];
    return (
      declaration &&
      ts.isImportSpecifier(declaration) &&
      (declaration.propertyName ?? declaration.name).text === 'Component' &&
      declaration.parent.parent.parent.moduleSpecifier.text === '@angular/core'
    );
  }
  if (ts.isPropertyAccessExpression(target) && target.name.text === 'Component') {
    const declaration = checker.getSymbolAtLocation(target.expression)?.declarations?.[0];
    return (
      declaration &&
      ts.isNamespaceImport(declaration) &&
      declaration.parent.parent.moduleSpecifier.text === '@angular/core'
    );
  }
  return false;
}

function resolveDemo(checker, registration, location, demoKey) {
  const symbol = followAlias(
    checker,
    ts.isShorthandPropertyAssignment(registration)
      ? checker.getShorthandAssignmentValueSymbol(registration)
      : checker.getSymbolAtLocation(registration.initializer),
  );
  const declaration = symbol?.declarations?.find(ts.isClassDeclaration);
  const decorator =
    declaration &&
    ts.getDecorators(declaration)?.find((node) => isComponentDecorator(checker, node));
  const metadata = decorator?.expression.arguments[0];
  const selector =
    metadata && ts.isObjectLiteralExpression(metadata) && valueOf(metadata, 'selector');

  if (!selector) {
    throw new Error(`${location}: missing Angular selector for ${demoKey}`);
  }
  if (!ts.isStringLiteralLike(selector) || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(selector.text)) {
    throw new Error(`${location}: invalid Angular selector for ${demoKey}: ${selector.getText()}`);
  }

  const source = declaration.getSourceFile();
  const module = checker.getSymbolAtLocation(source);
  const exportedName =
    module &&
    checker
      .getExportsOfModule(module)
      .find((candidate) => followAlias(checker, candidate) === symbol)
      ?.getName();
  return { id: selector.text, file: source.fileName, exportedName };
}

function discoverExamples() {
  const pagePaths = globSync('**/ng-doc.page.ts', {
    cwd: componentsDirectory,
    exclude: ['**/node_modules', '**/dist'],
  }).sort();
  const configPath = resolve('apps/docs/tsconfig.app.json');
  const { options } = ts.getParsedCommandLineOfConfigFile(
    configPath,
    { noLib: true, types: [] },
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic(diagnostic) {
        throw new Error(
          `${configPath}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')}`,
        );
      },
    },
  );
  const program = ts.createProgram(
    pagePaths.map((path) => resolve(componentsDirectory, path)),
    options,
  );
  const checker = program.getTypeChecker();
  const catalog = [];
  const details = [];
  const locations = new Map();

  for (const pagePath of pagePaths) {
    const page = readPageDeclaration(program, resolve(componentsDirectory, pagePath));
    const route = componentRoute(program, page);
    if (route[0] !== 'components') continue;

    const { file, declaration } = page;
    const markdown = valueOf(declaration, 'mdFile');
    if (!markdown) continue;
    const usesMarkdownList = ts.isArrayLiteralExpression(markdown);
    const markdownFiles = (usesMarkdownList ? markdown.elements : [markdown]).map((element) =>
      literalString(element, file, 'mdFile'),
    );
    const demos = valueOf(declaration, 'demos');
    const registrations = demos && ts.isObjectLiteralExpression(demos) ? demos.properties : [];
    const routePath = '/' + route.join('/');
    const componentTitle = literalString(valueOf(declaration, 'title'), file, 'title');
    const configuredRoute = valueOf(declaration, 'route');
    const ngDocPage = {
      title: componentTitle,
      mdFile: usesMarkdownList ? markdownFiles : markdownFiles[0],
      ...(configuredRoute && ts.isStringLiteralLike(configuredRoute)
        ? { route: configuredRoute.text }
        : {}),
    };

    for (const markdownFile of markdownFiles) {
      const markdownPath = resolve(dirname(file), markdownFile);
      for (const example of readExamples(markdownPath, routePath, ngDocPage)) {
        const { demoKey, title, summary, descriptionHtml, inputs, location } = example;
        const registration = registrations.find((property) => nameOf(property) === demoKey);
        if (
          !registration ||
          !(ts.isShorthandPropertyAssignment(registration) || ts.isPropertyAssignment(registration))
        ) {
          throw new Error(`${location}: ${demoKey} is not registered in ${file}`);
        }
        const demo = resolveDemo(checker, registration, location, demoKey);
        const previous = locations.get(demo.id);
        if (previous) {
          throw new Error(
            `${location}: duplicate Angular selector "${demo.id}" for ${demoKey} (first used at ${previous})`,
          );
        }
        locations.set(demo.id, location);
        catalog.push({ id: demo.id, title, summary, componentTitle, componentRoute: routePath });
        details.push({ demo, pageFile: file, pagePath, demoKey, descriptionHtml, inputs });
      }
    }
  }
  return { catalog, details };
}

function modulePath(from, file) {
  return relative(from, file).split(sep).join('/').replace(/\.ts$/, '');
}

function detailModule(
  { demo, pageFile, pagePath, demoKey, descriptionHtml, inputs },
  dir,
  assetsRoot,
) {
  const assetsModule = [assetsRoot, dirname(pagePath), 'demo-assets']
    .filter((part) => part !== '.')
    .join('/')
    .split(sep)
    .join('/');
  const demoSource = JSON.stringify(modulePath(dir, demo.exportedName ? demo.file : pageFile));
  const demoKeyLiteral = JSON.stringify(demoKey);
  const previewImport = demo.exportedName
    ? `import { ${demo.exportedName} as component } from ${demoSource};`
    : `import page from ${demoSource};\nconst component = page.demos![${demoKeyLiteral}];`;
  return `import assets from ${JSON.stringify(assetsModule)};
${previewImport}

export default {
  component,
  descriptionHtml: ${JSON.stringify(descriptionHtml)},
  ${inputs ? `inputs: ${JSON.stringify(inputs)},\n  ` : ''}sources: assets[${demoKeyLiteral}] ?? [],
};
`;
}

function writeOutput(file, source) {
  const target = join(outputDirectory, file);
  const text = '// Generated by generate-docs-examples.mjs.\n' + source;
  try {
    if (readFileSync(target, 'utf8') === text) return;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const temporary = `${target}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, text);
    renameSync(temporary, target);
  } finally {
    rmSync(temporary, { force: true });
  }
}

function writeLoaders(engine, details, assetsRoot) {
  const directory = `details-${engine}`;
  const targetDirectory = join(outputDirectory, directory);
  mkdirSync(targetDirectory, { recursive: true });
  const loaders = [];
  for (const detail of details) {
    const { id } = detail.demo;
    writeOutput(`${directory}/${id}.ts`, detailModule(detail, targetDirectory, assetsRoot));
    loaders.push(
      `  ${JSON.stringify(id)}: () => import('./${directory}/${id}').then((module) => module.default),`,
    );
  }
  writeOutput(
    `loaders.${engine}.ts`,
    `import type { ExampleLoader } from '${detailTypes}';

export const EXAMPLE_LOADERS: Record<string, ExampleLoader> = {
${loaders.join('\n')}
};
`,
  );
}

try {
  const { catalog, details } = discoverExamples();
  const assetRoot = '@ng-doc/generated/guides';
  writeLoaders('vite', details, assetRoot);
  writeLoaders('legacy', details, `${assetRoot}/${componentsDirectory}`);
  writeOutput(
    'catalog.ts',
    `import type { ExampleCatalogEntry } from '${detailTypes}';

export const EXAMPLE_CATALOG: readonly ExampleCatalogEntry[] = ${JSON.stringify(catalog, null, 2)};
`,
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
