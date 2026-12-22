// What is seen of a fall is where it is. On the phone a slab hung in the sky over the Red Door: it had lain still, was carried down on to the heap,
// and its picture stayed behind; 162 of the laptop's 252 pieces were drawn in the wrong place. And a storey that went flat was one raft of 26 by 21 m.
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Collapse, LIMITS, type Limits, type Loose, type Stood } from '../../src/fall/collapse';
import type { Mound } from '../../src/fall/mound';
import { Show } from '../../src/fall/show';

const DT = 1 / 60, Q = { x: 0, y: 0, z: 0, w: 1 };
/** a block of rooms, 24 by 16 m, with small floors: only what is made of many can be wide */
const rooms = (n: number): Stood => { const blocks: Stood['blocks'] = [], joins: [number, number][] = [], put = (x: number, y: number, z: number, hx: number, hy: number, hz: number): number => blocks.push({ x, y, z, hx, hy, hz, q: Q, mass: 8 * hx * hy * hz * 2.4 }) - 1; let under: number[] = [];
  for (let s = 0; s < n; s++) { const now: number[] = []; for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { const w = put(4 * i - 10, 3 * s + 1.4, 4 * k - 6, .15, 1.4, 1.95), f = put(4 * i - 10, 3 * s + 2.9, 4 * k - 6, 1.95, .1, 1.95), j = 4 * i + k; joins.push([w, f]); if (under.length) joins.push([under[j], w]); if (i) joins.push([now[j - 4], f]); if (k) joins.push([now[j - 1], f]); now.push(f); } under = now; } return { blocks, joins, solid: new Uint8Array(blocks.length).fill(1) }; };
const mound: Mound = { x: 0, z: 0, turn: 0, base: 0, cell: 2, u: -20, v: -16, nu: 21, nv: 17, h: Array.from({ length: 21 * 17 }, () => 3), way: { u: 2, from: -16, to: 15, wide: 1.8 } };
const width = (l: Loose): number => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of l.parts) [[p.x, p.hx], [p.y, p.hy], [p.z, p.hz]].forEach(([v, h], k) => { lo[k] = Math.min(lo[k], v - h); hi[k] = Math.max(hi[k], v + h); }); return Math.max(...hi.map((v, k) => v - lo[k])); };
/** all of it lets go at once, so that there is room for few and large chunks; `deaf`: the picture isn't told that what lay still moves on, as it was */
const fall = async (limits: Limits, deaf = false): Promise<{ shown: number; wrong: number; flat: number; lump: number; busy: boolean }> => {
  const phys = await Physics.create(); phys.addStatic([{ x: 0, y: -1, z: 0, hx: 60, hy: 1, hz: 60 }]); const c = new Collapse(phys, limits), show = new Show(c), what = { ...rooms(8), mound }; if (deaf) c.onMove = () => {}; const come = c.onBody; let flat = 0, lump = 0; c.onBody = (l, here) => { come(l, here); if (here) { if (l.stage === 'heap') flat = Math.max(flat, width(l)); else lump = Math.max(lump, width(l)); } };
  show.open('t', what); c.open('t', what); c.fall('t', what.blocks.map((_, i) => i), false);
  for (let t = 0; t < 90 && (c.busy || t < .5); t += DT) { c.tick(DT); phys.step(); show.tick(); show.frame(DT); } for (let i = 0; i < 3; i++) { show.tick(); show.frame(DT); }
  let wrong = 0; for (const { body, now } of show.bodies.values()) { const t = body.body.translation(); if (Math.hypot(t.x - now.x, t.y - now.y, t.z - now.z) > .05) wrong++; } const r = { shown: show.bodies.size, wrong, flat, lump, busy: c.busy }; phys.world.free(); return r;
};

describe('what is seen of a fall', () => { for (const [name, limits] of Object.entries(LIMITS)) it(`${name}: every piece is drawn where its body lies, and none is a raft; untold, pieces hang where they first lay still (the broken example)`, async () => {
  const r = await fall(limits), was = await fall(limits, true); expect(r.busy).toBe(false); expect(r.shown, JSON.stringify([r, was])).toBeGreaterThan(5); expect(r.wrong).toBe(0); expect(was.wrong, JSON.stringify(was)).toBeGreaterThan(0);
  expect(r.flat).toBeLessThan(13);
}, 120_000);
it('with no room for more than a few bodies the chunks are as wide as the house, and still nothing goes flat in one block that size', async () => {
  // the broken example is the chunk itself: it went flat as wide as it was
  const r = await fall({ ...LIMITS.phone, moving: 8 }); expect(r.lump, JSON.stringify(r)).toBeGreaterThan(20); expect(r.flat, JSON.stringify(r)).toBeLessThan(13); expect(r.wrong).toBe(0);
}, 120_000); });
