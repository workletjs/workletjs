import { globSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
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

function readStaticInput(node, location) {
  if (ts.isStringLiteral(node)) return node.text;
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isNumericLiteral(node) && Number.isFinite(Number(node.text))) return Number(node.text);
  if (
    ts.isPrefixUnaryExpression(node) &&
    node.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(node.operand)
  ) {
    return -readStaticInput(node.operand, location);
  }
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.map((element) => readStaticInput(element, location));
  }
  if (ts.isObjectLiteralExpression(node)) {
    return Object.fromEntries(
      node.properties.map((property) => {
        const name = nameOf(property);
        if (name === undefined || name === '__proto__' || !ts.isPropertyAssignment(property)) {
          throw new Error(`${location}: demo inputs require static property names and values`);
        }
        return [name, readStaticInput(property.initializer, location)];
      }),
    );
  }
  throw new Error(`${location}: demo inputs require static objects, arrays and literal values`);
}

function readDemoInputs(suffix, location) {
  const argument = suffix.trimStart();
  if (!argument.startsWith(',')) {
    return;
  }

  // Use the demo call's closing parenthesis to delimit the options, even when strings contain `) }}`.
  const text = '(' + argument.slice(1);
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, true, ts.LanguageVariant.Standard, text);
  let depth = 0;
  for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
    if (token === ts.SyntaxKind.OpenParenToken) depth++;
    if (token === ts.SyntaxKind.CloseParenToken && --depth === 0) break;
  }

  const end = scanner.getTokenEnd();
  const source = ts.createSourceFile('demo-options.ts', text.slice(0, end), ts.ScriptTarget.Latest);
  const [statement] = source.statements;
  const options =
    statement &&
    ts.isExpressionStatement(statement) &&
    ts.isParenthesizedExpression(statement.expression)
      ? statement.expression.expression
      : undefined;
  if (
    !options ||
    !ts.isObjectLiteralExpression(options) ||
    source.parseDiagnostics.length ||
    !/^\s*-?\}\}/.test(text.slice(end)) ||
    options.properties.some(
      (property) => !ts.isPropertyAssignment(property) || nameOf(property) === undefined,
    )
  ) {
    throw new Error(`${location}: demo options must be an object with static property names`);
  }

  const inputs = options.properties.findLast(
    (property) => nameOf(property) === 'inputs',
  )?.initializer;
  if (!inputs) {
    return;
  }
  if (!ts.isObjectLiteralExpression(inputs)) {
    throw new Error(`${location}: demo inputs must be a static object`);
  }
  return readStaticInput(inputs, location);
}

function readExamples(file) {
  const markdown = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const lines = markdown.split('\n');
  const examples = [];
  let heading;
  let fence;
  let inComment = false;
  let previousLine = '';
  let nextLineStart = 0;

  for (const [index, line] of lines.entries()) {
    const lineStart = nextLineStart;
    nextLineStart += line.length + 1;
    const fenceMarker = /^ {0,3}(\x60{3,}|~{3,})(.*)$/.exec(line);
    if (!inComment && fenceMarker) {
      const [, marker, remainder] = fenceMarker;
      if (!fence) {
        fence = marker;
      } else if (marker[0] === fence[0] && marker.length >= fence.length && !remainder.trim()) {
        fence = undefined;
      }
      previousLine = '';
      continue;
    }
    if (fence) {
      continue;
    }
    if (inComment || line.trimStart().startsWith('<!--')) {
      inComment = !line.includes('-->');
      previousLine = line;
      continue;
    }

    const currentHeading = /^ {0,3}#{1,6}[ \t]+(.+?)\s*$/.exec(line);
    if (currentHeading) {
      heading = currentHeading[1].replace(/\s+#+$/, '');
    }
    if (/^ {0,3}\{\{/.test(line)) {
      const template = markdown.slice(lineStart);
      const action = /^\s*\{\{-?\s*NgDocActions\.demo\s*\(\s*/.exec(template);
      if (!action) {
        previousLine = line;
        continue;
      }
      const call = /^(['"])([^'"\n]+)\1(?=\s*[,)])/.exec(template.slice(action[0].length));
      const location = `${file}:${index + 1}`;
      if (!call) {
        throw new Error(`${location}: NgDocActions.demo requires a literal demo name`);
      }
      const demoKey = call[2];
      const marker = /^\s*<!--\s*example-id:\s*(\S+?)\s*-->\s*$/.exec(previousLine);
      if (!marker) {
        throw new Error(`${location}: missing example-id for ${demoKey}`);
      }
      const id = marker[1];
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
        throw new Error(`${location}: invalid example-id "${id}" for ${demoKey}`);
      }
      if (!heading) {
        throw new Error(`${location}: missing example heading for ${demoKey}`);
      }
      const inputs = readDemoInputs(template.slice(action[0].length + call[0].length), location);
      examples.push({ id, title: heading, demoKey, inputs, location });
    }
    if (line.trim()) {
      previousLine = line;
    }
  }
  return examples;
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
