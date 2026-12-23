import { mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import { afterEach, beforeEach, expect, it } from 'vitest';
// @ts-expect-error a tool in plain JavaScript
import { asOnDisk } from '../../tools/pages.mjs';

let root: string, server: ViteDevServer, port: number;
const put = (path: string, text: string) => { const to = join(root, path); mkdirSync(join(to, '..'), { recursive: true }); writeFileSync(`${to}.new`, text); renameSync(`${to}.new`, to); };
const ask = async (path: string) => (await fetch(`http://localhost:${port}${path}`)).text();
beforeEach(async () => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'pages-')));
  put('pages/one/index.html', '<script type="module" src="/one/page.ts"></script>'); put('pages/one/page.ts', "import { a } from '../../src/a';\nexport const all = import.meta.glob('../../src/list/*.ts'); console.log(a);\n");
  put('src/a.ts', "export const a = 'first';\n"); put('src/list/one.ts', 'export const x = 1;\n'); put('src/deep.json', '{"is":"first"}');
  server = await createServer({ configFile: false, root: join(root, 'pages'), logLevel: 'silent', plugins: [asOnDisk(root)], optimizeDeps: { noDiscovery: true }, server: { port: 0, host: 'localhost', hmr: false, watch: null, fs: { allow: [root] } } });
  await server.listen(); port = (server.httpServer!.address() as { port: number }).port;
}, 60_000);
afterEach(async () => { await server.close(); rmSync(root, { recursive: true, force: true }); });

it('gives out every file as it lies on the disk, also one put in place of the old, without a watch', async () => {
  const a = `/@fs${root}/src/a.ts`, json = `/@fs${root}/src/deep.json?import`; expect(await ask('/one/page.ts')).toContain('src/a.ts');
  expect([await ask(a), await ask(json)]).toEqual([expect.stringContaining('first'), expect.stringContaining('first')]);
  for (const word of ['second', 'thirds']) { put('src/a.ts', `export const a = '${word}';\n`); put('src/deep.json', `{"is":"${word}"}`); expect(await ask(a)).toContain(word); expect(await ask(json)).toContain(word); }
}, 60_000);
it('knows files that came or went when a page is opened', async () => {
  await ask('/one/'); expect(await ask('/one/page.ts')).toContain('one.ts'); put('src/list/two.ts', 'export const x = 2;\n'); rmSync(join(root, 'src/list/one.ts'));
  await ask('/one/'); const now = await ask('/one/page.ts'); expect(now).toContain('two.ts'); expect(now).not.toMatch(/list\/one\.ts['"]: *\(/);
}, 60_000);
