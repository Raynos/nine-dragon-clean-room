// What the workers have worked out is kept between two starts (tools/made): a source that changed must never get an answer that was made with the old one.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
// @ts-expect-error a tool in plain JavaScript
import { builtName, filesOf } from '../../tools/made/closure.mjs';
// @ts-expect-error a tool in plain JavaScript
import { store } from '../../tools/made/store.mjs';

const root = mkdtempSync(join(tmpdir(), 'made-')), put = (name: string, text: string): void => { mkdirSync(join(root, name, '..'), { recursive: true }); writeFileSync(join(root, name), text); };
let server: Server, at = '';
beforeAll(async () => {
  put('pnpm-lock.yaml', 'one'); put('pages/x.html', ''); put('src/size.json', '{"wide":4}');
  put('src/worker.ts', "import type { T } from './only-a-type'; import { a } from './part'; const all = import.meta.glob('./districts/*/shapes.ts'); onmessage = () => postMessage(a);");
  put('src/part.ts', "export { a } from './deep';"); put('src/deep.ts', "import size from './size.json'; export const a = size.wide;"); put('src/only-a-type.ts', 'export type T = 1;');
  put('src/districts/here/shapes.ts', "import { b } from './mine'; export const s = b;"); put('src/districts/here/mine.ts', 'export const b = 1;'); put('src/districts/there/shapes.ts', 'export const s = 2;');
  const kept = store({ sources: root, at: join(root, 'kept') }); server = createServer((ask, say) => { if (!kept(ask, say)) say.writeHead(404).end(); });
  await new Promise<void>((done) => { server.listen(0, '127.0.0.1', done); }); at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => { server.close(); rmSync(root, { recursive: true, force: true }); });
const name = async (id = ''): Promise<string> => { const r = await fetch(`${at}/__made/name?of=${encodeURIComponent(`/@fs/${root}/src/worker.ts`.replace('//', '/'))}${id && `&for=${id}`}`), t = await r.text(); expect(t).toMatch(/^[0-9a-f]{64}$/); return t; };

it('a source has another name as soon as anything it is made of changes, however deep', async () => {
  const first = await name(), here = await name('here'); expect(await name()).toBe(first); expect(here).not.toBe(first);
  for (const [file, text] of [['src/size.json', '{"wide":5}'], ['src/deep.ts', "import size from './size.json'; export const a = size.wide + 1;"], ['pnpm-lock.yaml', 'two'], ['src/worker.ts', "import { a } from './part'; onmessage = () => postMessage(a + 1);"]] as const) {
    const was = await name(); put(file, text); if (file === 'pnpm-lock.yaml') expect(await name(), 'no package is in it').toBe(was); else expect(await name(), file).not.toBe(was);
  }
});
it("a district's shapes go by its own sources, and not by its neighbour's", async () => {
  put('src/worker.ts', "import { cards } from './cards'; const all = import.meta.glob('./districts/*/shapes.ts'); onmessage = () => [all, cards];");
  put('src/cards.ts', "import * as here from './districts/here/card'; import * as there from './districts/there/card'; export const cards = [here, there];"); put('src/districts/here/card.ts', 'export const open = true;'); put('src/districts/there/card.ts', 'export const open = true;'); const here = await name('here'), there = await name('there');
  put('src/districts/here/mine.ts', 'export const b = 2;'); expect(await name('here')).not.toBe(here); expect(await name('there')).toBe(there);
  // (a card of the other one counts only for whoever reads it)
  const now = await name('here'), all = await name(); put('src/districts/there/card.ts', 'export const open = false;'); expect(await name('here')).toBe(now); expect(await name()).not.toBe(all); put('src/districts/here/mine.ts', "import { open } from '../there/card'; export const b = open ? 1 : 2;");
  const reads = await name('here'); put('src/districts/there/card.ts', 'export const open = true;'); expect(await name('here')).not.toBe(reads); put('src/cards.ts', 'export const cards = [];'); expect(await name('there')).not.toBe(there);
});
it('what is kept comes back as it was, and what is not there says so', async () => {
  const key = 'ab'.repeat(32), body = new Uint8Array(300_000).map((_, i) => i % 251); expect((await fetch(`${at}/__made/${key}`)).status).toBe(204);
  expect((await fetch(`${at}/__made/${key}`, { method: 'PUT', body })).status).toBe(204); expect(new Uint8Array(await (await fetch(`${at}/__made/${key}`)).arrayBuffer())).toEqual(body);
  expect((await fetch(`${at}/__made/../../package.json`)).status, 'nothing outside it').not.toBe(200); expect((await fetch(`${at}/__made/..%2Fx`)).status).toBe(400);
});
it('whatever it cannot follow has no name, so nothing of it is kept', async () => {
  put('src/odd.ts', 'const x = "./part"; void import(x);'); await expect(filesOf(join(root, 'src/odd.ts'))).rejects.toThrow('works out the name'); put('src/gone.ts', "import './nowhere';"); await expect(filesOf(join(root, 'src/gone.ts'))).rejects.toThrow('not there');
});
it('a built script goes by all the files it names', async () => {
  put('built/worker-AAAAAAAA.js', 'import"./part-BBBBBBBB.js"'); put('built/part-BBBBBBBB.js', 'one'); const was = await builtName(join(root, 'built'), 'worker-AAAAAAAA.js'); put('built/part-BBBBBBBB.js', 'two'); expect(await builtName(join(root, 'built'), 'worker-AAAAAAAA.js')).not.toBe(was);
});
it('the five workers of the game can be followed', async () => {
  const src = join(import.meta.dirname, '../../src'), skips = (f: string): boolean => /\/districts\/[^/]+\/(shapes|look)\.ts$/.test(f);
  for (const w of ['look/light/worker.ts', 'look/far/cells-worker.ts', 'crowd/worker.ts', 'town/tailor-worker.ts', 'zone/city/shapes-worker.ts']) expect((await filesOf(join(src, w), { skips })).files.size, w).toBeGreaterThan(3);
  expect([...(await filesOf([join(src, 'zone/city/shapes-worker.ts'), join(src, 'districts/ring-above/shapes.ts')], { skips })).files.keys()].some((f) => f.endsWith('ring-above/crown.ts'))).toBe(true);
}, 60_000);
