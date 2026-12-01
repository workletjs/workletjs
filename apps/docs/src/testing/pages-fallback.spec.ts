import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { URL, fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const fallback = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), '../../public/404.html'),
  'utf8',
);

async function openFallback(address: string, index?: string) {
  const parser = new DOMParser();
  const document = parser.parseFromString(fallback, 'text/html');
  const script = document.querySelector('script')?.textContent;
  const location = new URL(address, 'https://workletjs.github.io');
  const fetch = vi.fn().mockResolvedValue({ ok: index !== undefined, text: async () => index });
  await runInNewContext(`(async () => { ${script} })()`, { document, location, fetch, DOMParser });
  return { document, fetch, location };
}

describe('GitHub Pages fallback', () => {
  it.each(['/', '/preview/', '/v22.2.0/', '/v22.3.0-beta.1+test/'])(
    'loads the index for %s and keeps the detail address',
    async (base) => {
      const address = `${base}examples/simple-map?q=two%20words#map`;
      const index = `<!doctype html>
        <base href="${base}">
        <link rel="stylesheet" href="assets/styles.css">
        <wol-docs-root></wol-docs-root>
        <script type="module" crossorigin src="assets/main.js"></script>`;

      const { document, fetch, location } = await openFallback(address, index);

      expect(fetch).toHaveBeenCalledExactlyOnceWith(`${base}index.html`, { redirect: 'error' });
      expect(document.querySelector('base')?.getAttribute('href')).toBe(base);
      expect(document.querySelector('wol-docs-root')).toBeTruthy();
      expect(document.querySelector('script')?.getAttribute('src')).toBe('assets/main.js');
      expect(location.href).toBe(`https://workletjs.github.io${address}`);
    },
  );

  it('shows the missing page when the requested version has no index', async () => {
    const { document, fetch } = await openFallback('/v99.0.0/examples/simple-map');

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(document.querySelector('#missing-page')?.hasAttribute('hidden')).toBe(false);
    expect(document.querySelector('wol-docs-root')).toBeNull();
  });
});
