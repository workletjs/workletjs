import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const deployWorkflow = readFileSync(
  fileURLToPath(new URL('../.github/workflows/deploy.yml', import.meta.url)),
  'utf8',
);
const deployVersionSection = deployWorkflow.match(/  deploy-version:\n[\s\S]*/)?.[0] ?? '';
const previewWorkflow = readFileSync(
  fileURLToPath(new URL('../.github/workflows/deploy-preview.yml', import.meta.url)),
  'utf8',
);
const prChecksWorkflow = readFileSync(
  fileURLToPath(new URL('../.github/workflows/pr-checks.yml', import.meta.url)),
  'utf8',
);
const workspacePackage = JSON.parse(
  readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf8'),
);
const deployMetadataFunctions =
  deployWorkflow
    .match(/          resolve_is_prerelease\(\) \{\n[\s\S]*?\n          \}/)?.[0]
    .replace(/^ {10}/gm, '') ?? '';

function resolveIsPrerelease(version) {
  return spawnSync(
    'bash',
    ['-c', `${deployMetadataFunctions}\nresolve_is_prerelease "$1"`, 'bash', version],
    {
      encoding: 'utf8',
    },
  );
}

test('workflow_dispatch requires an explicit tag input', () => {
  assert.match(deployWorkflow, /workflow_dispatch:\n\s+inputs:\n\s+tag:\n/);
  assert.match(deployWorkflow, /workflow_dispatch:[\s\S]*required:\s*true/);
  assert.match(deployWorkflow, /git rev-parse "refs\/tags\/\$\{TAG_NAME\}"/);
});

test('classifies SemVer prerelease tags for deploy gating', () => {
  for (const version of ['22.0.0-alpha.1', '22.0.0-beta.0', '22.0.0-rc.2', '22.0.0-next.1']) {
    const result = resolveIsPrerelease(version);

    assert.equal(result.status, 0);
    assert.equal(result.stdout.trim(), 'true');
  }
});

test('keeps stable and build-metadata-only versions deployable as latest', () => {
  for (const version of ['22.0.0', '22.0.0+build-alpha']) {
    const result = resolveIsPrerelease(version);

    assert.equal(result.status, 0);
    assert.equal(result.stdout.trim(), 'false');
  }
});

test('gates latest deploys on stable versions only', () => {
  assert.match(
    deployWorkflow,
    /deploy-latest:[\s\S]*needs:\s+resolve-deploy-metadata[\s\S]*if:\s+\$\{\{ needs\.resolve-deploy-metadata\.outputs\.is_prerelease == 'false' \}\}/,
  );
});

test('preserves prefixed deployments and the shared fallback when publishing a release', () => {
  const latest =
    deployWorkflow.match(/  deploy-latest:\n[\s\S]*?(?=\n  deploy-version:)/)?.[0] ?? '';
  assert.match(latest, /keep_files:\s+true/);
  assert.doesNotMatch(latest, /destination_dir:/);
  assert.doesNotMatch(deployWorkflow, /cp .*index\.html .*404\.html/);
});

test('serializes deploy jobs that push to the shared pages repository', () => {
  const sharedConcurrencyGroup =
    /concurrency:\n\s+group:\s+pages-deploy-\$\{\{ github\.workflow \}\}-\$\{\{ needs\.resolve-deploy-metadata\.outputs\.tag_name \}\}\n\s+cancel-in-progress:\s+false/;

  assert.match(
    deployWorkflow,
    /deploy-latest:[\s\S]*external_repository:\s+workletjs\/workletjs\.github\.io/,
  );
  assert.match(
    deployWorkflow,
    /deploy-version:[\s\S]*external_repository:\s+workletjs\/workletjs\.github\.io/,
  );
  assert.match(
    deployWorkflow,
    new RegExp(`deploy-latest:[\\s\\S]*${sharedConcurrencyGroup.source}`),
  );
  assert.match(
    deployWorkflow,
    new RegExp(`deploy-version:[\\s\\S]*${sharedConcurrencyGroup.source}`),
  );
});

test('deploys versioned docs from resolved tag metadata', () => {
  assert.match(deployVersionSection, /needs:\s+resolve-deploy-metadata/);
  assert.doesNotMatch(deployVersionSection, /needs:[\s\S]*deploy-latest/);
  assert.match(
    deployWorkflow,
    /ref:\s+refs\/tags\/\$\{\{ needs\.resolve-deploy-metadata\.outputs\.tag_name \}\}/,
  );
  assert.match(
    deployVersionSection,
    /DOCS_BASE_HREF:\s+\/\$\{\{ needs\.resolve-deploy-metadata\.outputs\.tag_name \}\}\//,
  );
  assert.match(deployVersionSection, /run:\s+pnpm run build:docs/);
  assert.doesNotMatch(deployVersionSection, /--base-href|pnpm dlx nx/);
  assert.match(
    deployWorkflow,
    /destination_dir:\s+\$\{\{ needs\.resolve-deploy-metadata\.outputs\.tag_name \}\}/,
  );
});

test('publishes preview assets under preview and the shared fallback at the site root', (t) => {
  assert.equal(
    workspacePackage.scripts['build:docs-preview'],
    'DOCS_BASE_HREF=/preview/ nx build docs',
  );
  assert.match(previewWorkflow, /run:\s+pnpm run build:docs-preview/);
  assert.match(previewWorkflow, /keep_files:\s+true/);
  assert.doesNotMatch(previewWorkflow, /destination_dir:/);

  const stagingScript = previewWorkflow.match(
    /- name: Stage the preview and site-wide fallback\n\s+run: \|\n((?: {10}[^\n]*\n)+)/,
  )?.[1];
  const publishDir = previewWorkflow.match(/publish_dir:\s+(\S+)/)?.[1];
  assert.ok(stagingScript);
  assert.ok(publishDir);

  const workspace = mkdtempSync(join(tmpdir(), 'workletjs-preview-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const output = join(workspace, 'dist/apps/docs/browser');
  mkdirSync(join(output, 'assets'), { recursive: true });
  writeFileSync(join(output, 'index.html'), 'preview application');
  writeFileSync(join(output, '404.html'), 'shared fallback');
  writeFileSync(join(output, 'assets/main.js'), 'preview assets');

  const result = spawnSync('bash', ['-e', '-c', stagingScript], {
    cwd: workspace,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  const published = join(workspace, publishDir);
  assert.equal(readFileSync(join(published, '404.html'), 'utf8'), 'shared fallback');
  assert.equal(readFileSync(join(published, 'preview/index.html'), 'utf8'), 'preview application');
  assert.equal(readFileSync(join(published, 'preview/assets/main.js'), 'utf8'), 'preview assets');
  assert.equal(existsSync(join(published, 'preview/404.html')), false);
});

test('PR checks build both the component library and production documentation', () => {
  const buildJob = prChecksWorkflow.match(/  build:\n[\s\S]*/)?.[0] ?? '';

  assert.match(buildJob, /node-version:\s+'24'/);
  assert.match(buildJob, /run:\s+pnpm install --frozen-lockfile/);
  assert.match(buildJob, /run:\s+pnpm build\s*\n/);
  assert.match(buildJob, /run:\s+pnpm build:docs\s*\n/);
});

test('the root test command includes deployment contract regressions', () => {
  assert.match(workspacePackage.scripts['test:scripts'], /scripts\/deploy-workflow\.spec\.mjs/);
  assert.match(workspacePackage.scripts.test, /pnpm run test:scripts/);
});

test('keeps the version deploy commit message on one line', () => {
  assert.match(
    deployWorkflow,
    /env:\n\s+DEPLOY_TAG:\s+\$\{\{ needs\.resolve-deploy-metadata\.outputs\.tag_name \}\}/,
  );
  assert.match(
    deployWorkflow,
    /commit_message: 'chore\(release\): Deploy website for version \$\{\{ env\.DEPLOY_TAG \}\}'/,
  );
});
