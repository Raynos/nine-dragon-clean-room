// A district's shapes are drawn in a worker (src/zone/city/shapes.ts): drawn on the page they stop the picture for up to 0.4 s, just when he comes near.
//
// To show that a split has changed nothing, before it and after it:   SUM=the-well npx vitest run tests/zone/in-the-worker.test.ts
// It says for each shape how many triangles it has and a fingerprint of all its corners and colours, then how many solids and lamps. Both times the same lines.
// (That the worker sends exactly what the page would draw is tried for every split district in shapes.test.ts. This one compares the old look with the new)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import type { Shape } from '../../src/look/parts/shape';
import { looksOf } from '../../src/zone/city/district';

// (no picture is decoded here: the loader would ask four times and wait 45 s each, src/look/pictures.ts)
vi.mock('../../src/look/pictures', () => ({ compressed: async () => new THREE.Texture(), pictureAt: async () => new THREE.Texture() }));
/** These have none yet (23 December 2026). The list only gets shorter, and no new one comes in. Whoever has split his look needn't touch it: a name too many does no harm, and it goes later */
const WITHOUT = ['coffin-row', 'first-station', 'hanging-village', 'riverside'];
const AT = new URL('../../src/districts/', import.meta.url), has = (id: string, file: string): boolean => existsSync(new URL(`${id}/${file}`, AT));

it('every district has its shapes in a file for the worker', () => {
  const without = readdirSync(AT).filter((id) => has(id, 'look.ts') && !has(id, 'shapes.ts'));
  expect(without.filter((id) => !WITHOUT.includes(id)), 'draws its shapes on the page: put them into a shapes.ts, see src/zone/city/shapes.ts').toEqual([]);
});

const id = process.env.SUM;
it.runIf(id)('the sum of all that a district draws', async () => {
  // (as in rails-hold.test.ts: the kits' files come off the disk, and what is painted is nothing here)
  const nothing: unknown = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator || k === 'then' ? undefined : nothing), apply: () => nothing, set: () => true }), canvas = (): unknown => ({ width: 4, height: 4, style: {}, getContext: () => nothing, addEventListener: () => {} });
  vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, addEventListener: () => {}, fonts: { load: async () => [], ready: Promise.resolve(), add: () => {} } });
  vi.stubGlobal('Image', class { width = 4; height = 4; onload?: () => void; set src(_: string) { queueMicrotask(() => this.onload?.()); } addEventListener(on: string, f: () => void): void { if (on === 'load') queueMicrotask(f); } async decode(): Promise<void> {} });
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation((_, done) => { const c = canvas() as HTMLImageElement; done?.(c); return c; });
  vi.stubGlobal('fetch', async (what: string | URL | Request) => new Response(readFileSync(`.${String(what instanceof Request ? what.url : what).split('?')[0]!}`)));
  const { look, ground, lamps, solids } = await looksOf(id!, { phone: false, done: () => false }), says = (line: string): void => { process.stderr.write(`${line}\n`); };
  const print = (s: Shape): string => { let h = 2166136261; const g = s.build(); for (const name of Object.keys(g.attributes).sort()) for (const v of (g.attributes[name] as THREE.BufferAttribute).array) h = Math.imul(h ^ Math.round(v * 1000), 16777619); return (h >>> 0).toString(16); };
  const { shapes = {}, lens, movers, ...rest } = look ?? {}, all = [...Object.entries(shapes), ...Object.entries(rest).filter((e): e is [string, Shape] => typeof (e[1] as Shape | undefined)?.build === 'function')].sort(([a], [b]) => (a < b ? -1 : 1));
  for (const [name, s] of all) says(`${id} ${name}: ${s.triangles} triangles, ${s.triangles ? print(s) : 'empty'}, ${s.panes?.length ?? 0} panes, ${s.boards?.length ?? 0} boards, ${s.bills?.length ?? 0} bills`);
  says(`${id}: ${all.reduce((n, [, s]) => n + s.triangles, 0)} triangles, ${ground?.solids?.length ?? 0} solids, ${solids?.length ?? 0} that stop light, ${lamps?.length ?? 0} lamps, ${lens?.length ?? 0} for the lens, ${movers?.length ?? 0} that move`); expect(all.length).toBeGreaterThan(0);
}, 170_000);
