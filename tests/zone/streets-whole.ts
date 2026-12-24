// What stands about in the districts never cuts a street in two where a man still fits through. The page shuts the floors round everything a district sets down, with 30 cm for a man's side (city/edge.ts, shuts; the last 10 of them count as narrow),
// and the floors lie half a metre apart: a counter 2 cm too far out shut the last row beside it, and for the arrow the deck ended there. In missions 15 and 20 it sent him back over Goodnight Bridge until the
// time was up (24 December 2026). So the whole city is walked three times: bare, with everything there, and with everything 10 cm narrower. What only the last one reaches is such a cut. (On that day there were nine; since what is only narrow stays open, a street is cut only where things stand near from two sides.)
//
// All looks are loaded for it, which takes over a minute, and more memory than one run has: the server does that, in three parts (streets-whole-*.test.ts). Here: ONLY=<id>,<id> npx vitest run
// tests/zone/streets-whole-1.test.ts (these districts alone).
// The cure is a few centimetres: move or narrow what it names, till the row of floor beside it is free again. Not the 30 cm: his side is 32.
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { expect, vi } from 'vitest';
import type { Solid } from '../../src/core/place';
import { CARDS, forgetsLook, laters, looksOf } from '../../src/zone/city/district';
import { shuts } from '../../src/zone/city/edge';
import { all, spot } from './follows';

export interface Thing { of: string; q: Solid }
/** floors (0.5 m each way): less than that is a corner behind something, and nobody is sent there */ const LEAST = 25;
/** Known, being mended (24 December 2026): the district whose things cut something off, and how many such places it has. A number may only go down; whoever mends the last one takes the line out */
const OWED: Readonly<Record<string, number>> = {};
const { env } = process, only = env.ONLY?.split(',');
/** (on the server, or for the districts one asks for) */ export const asked = !!(env.CI || only);
/** what the things there cut off, by whose they are */
export function cutsBy(things: readonly Thing[]): Map<string, string[]> {
  type Seen = Map<number, Uint8Array>; interface Shut { of: string; q: Solid; s: ReturnType<typeof shuts> }
  const R = all.code('0,0,1', 0), has = (s: Seen, f: number): boolean => !!s.get(Math.floor(f / R))?.[f % R];
  const start = all.nearestId(spot('red-door', 'stop'), 2.5), walked = (): Seen => { const seen: Seen = new Map(), mark = (f: number): boolean => { const c = Math.floor(f / R); let a = seen.get(c); if (!a) seen.set(c, a = new Uint8Array(R)); if (a[f % R]) return false; a[f % R] = 1; return true; }, q = [start]; mark(start); while (q.length) for (const g of [...all.beside(q.pop()!)]) if (g >= 0 && mark(g)) q.push(g); return seen; };
  const stand = (narrower: number): Shut[] => things.flatMap(({ of, q }) => { const s = shuts({ ...q, hx: Math.max(.01, q.hx - narrower), hz: Math.max(.01, q.hz - narrower) }); if (s.max.y <= s.min.y) return []; all.close(s.min, s.max, 'things', s.on, narrower ? undefined : s.core); return [{ of, q, s }]; });
  const bare = walked(); stand(.1); const narrow = walked(); all.open('things'); const there = stand(0), full = walked(); all.open('things');
  const lost = new Set<number>(); for (const [c, m] of narrow) { const w = full.get(c); for (let n = 0; n < R; n++) if (m[n] && !w?.[n] && has(bare, c * R + n)) lost.add(c * R + n); }
  const cuts = new Map<string, string[]>();
  while (lost.size) {
    const f0 = lost.values().next().value!, q = [f0], lump = [f0]; lost.delete(f0); while (q.length) for (const g of [...all.beside(q.pop()!)]) if (lost.delete(g)) { q.push(g); lump.push(g); } if (lump.length < LEAST) continue;
    // (where it hangs on what he does reach, and what stands within a step of there)
    let door: number | null = null; for (const f of lump) if ([...all.beside(f)].some((g) => g >= 0 && has(full, g))) { door = f; break; } const p = all.point(door ?? f0), by = there.filter(({ s: { min, max } }) => p.x > min.x - .6 && p.x < max.x + .6 && p.y > min.y && p.y < max.y && p.z > min.z - .6 && p.z < max.z + .6), of = by[0]?.of ?? 'nobody', say = (v: { x: number; y: number; z: number }): string => `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)}`;
    cuts.set(of, [...cuts.get(of) ?? [], `${lump.length} floors round ${say(all.point(lump[lump.length >> 1]!))}, cut at ${say(p)} by ${by.slice(0, 4).map((b) => `${b.of} ${say(b.q)}`).join(' or ')}`]);
  }
  return cuts;
}
/** the districts of one part, or those one asks for */
export async function whole(part: number, of: number): Promise<void> {
  // (a look is loaded whole, as in the game, for what is solid in it. Its shapes come off the disk; what it paints and its pictures are nothing here)
  const web = globalThis.fetch, nothing: unknown = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator || k === 'then' ? undefined : nothing), apply: () => nothing, set: () => true });
  const canvas = (): unknown => ({ width: 4, height: 4, style: {}, getContext: () => nothing, addEventListener: () => {} });
  vi.stubGlobal('Image', class { width = 4; height = 4; onload?: () => void; set src(_: string) { queueMicrotask(() => this.onload?.()); } addEventListener(on: string, f: () => void): void { if (on === 'load') queueMicrotask(f); } async decode(): Promise<void> {} });
  vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, addEventListener: () => {}, fonts: { load: async () => [], ready: Promise.resolve(), add: () => {} } });
  vi.stubGlobal('fetch', async (what: string | URL | Request, how?: RequestInit) => { const at = String(what instanceof Request ? what.url : what); return at.startsWith('/') ? new Response(readFileSync(`.${at.split('?')[0]!}`)) : web(what, how); });
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation((_, done) => { const c = canvas() as HTMLImageElement; done?.(c); return c; });
  const things: Thing[] = [], open = CARDS.filter((c) => (only ? only.includes(c.id) : c.open || laters(c).some((l) => l.card.open)));
  for (const c of only ? open : open.filter((_, i) => i % of === part)) { const { at = { x: 0, y: 0, z: 0 }, ground } = await looksOf(c.id, { phone: false, done: () => true }); for (const b of ground?.solids ?? []) if (!b.edge) things.push({ of: c.id, q: { tone: b.tone, hx: b.hx, hy: b.hy, hz: b.hz, ...(b.rot && { rot: { ...b.rot } }), ...(b.hull && { hull: [...b.hull] }), x: b.x + at.x, y: b.y + at.y, z: b.z + at.z } }); /* (all of them at once are more than the memory holds) */ forgetsLook(c.id); }
  const cuts = cutsBy(things);
  if (env.SAYS) console.log([...cuts].map(([of, l]) => `CUTS ${of} ${l.length}: ${l.join('; ')}`).join('\n')); expect([...cuts].filter(([of, l]) => l.length > (OWED[of] ?? 0)).map(([of, l]) => `${of}: ${l.join('; ')}`)).toEqual([]);
}
