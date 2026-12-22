// What really falls (B10a): just the blocks that are named, none left in the air, never more loose bodies than the budget, a round
// after the one before has landed, and in the end all of it at rest.
import type { Collider, Cuboid } from '@dimforge/rapier3d-compat';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Physics } from '../../src/core/physics';
import { Asker, Court, type Ask } from '../../src/fall/asker';
import { Collapse, fromGraph, fromMeasured, LIMITS, type Limits, type Stood } from '../../src/fall/collapse';
import type { Graph } from '../../src/fall/graph';
import type { Measured } from '../../src/fall/measured';
import { compile } from '../../src/plan/compile';
import { five } from '../../src/plan/five';

const DT = 1 / 60, stage = async (floor: number, limits: Limits = LIMITS.laptop): Promise<Collapse> => { const phys = await Physics.create(); phys.addStatic([{ x: 100, y: floor - 5, z: 0, hx: 600, hy: 5, hz: 600 }]); return new Collapse(phys, limits); };
/** on, until nothing moves or this many seconds are over */
const run = (c: Collapse, secs: number, each: () => void = () => {}): number => { let t = 0; for (; t < secs && (c.busy || t < .5); t += DT) { c.tick(DT); c.phys.step(); each(); } return t; };
/** how low a box reaches */
const foot = (c: Collider): number => { const h = (c.shape as Cuboid).halfExtents, q = c.rotation(); return c.translation().y - Math.abs(2 * (q.x * q.y + q.z * q.w)) * h.x - Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) * h.y - Math.abs(2 * (q.y * q.z - q.x * q.w)) * h.z; };
/** Rubble that hangs in the air: followed up from what stands, each piece must lie on one that is held. (Touching at the side, or from above, holds nothing) */
const hangs = (c: Collapse): number => {
  c.phys.step(); const w = c.phys.world, held = new Set<number>(), on = new Map(c.rubble.map((l) => { const under: number[] = []; for (let i = 0; i < l.body.numColliders(); i++) { const o = l.body.collider(i), t = o.translation(); w.intersectionsWithShape({ x: t.x, y: t.y - .3, z: t.z }, o.rotation(), o.shape, (q) => { const b = q.parent(); if (!b || !c.rubble.some((r) => r.body.handle === b.handle) || foot(q) < foot(o) || q.translation().y < t.y) under.push(b ? b.handle : -1); return true; }, undefined, undefined, undefined, l.body); } return [l.body.handle, under] as const; })), mine = new Set(on.keys());
  for (let more = true; more;) { more = false; for (const [h, under] of on) if (!held.has(h) && under.some((u) => !mine.has(u) || held.has(u))) { held.add(h); more = true; } } return on.size - held.size;
};
const door = (): { g: Graph; floor: number; foot: number[] } => { const p = five['Red Door'](), floor = p.ground(173, 39), g = compile({ ...p, ground: () => floor }).graph; return { g, floor, foot: g.pieces.flatMap((q, i) => q.kind === 'bay' && q.s === 0 ? [i] : []) }; };
/** the asker and the thread's half, without a thread: one round of the sum a tick */
const sum = (g: Graph, c: Collapse): { asker: Asker; step: () => void } => { const mail: Ask[] = [], asker = new Asker((q) => mail.push(q)), court = new Court((a) => asker.hear(a), () => 0); c.open('b', fromGraph(g)); asker.open('b', { graph: g }); return { asker, step: () => { while (mail.length) court.ask(mail.shift()!); court.step(); } }; };

describe('the Red Door block comes down', () => {
  for (const [name, limits] of Object.entries(LIMITS)) it(`${name}: within its budget, in one heap, all of it at rest`, async () => {
    const { g, floor, foot } = door(), c = await stage(floor, limits), { asker, step } = sum(g, c), gone = new Set<number>(); let first = true, most = 0, let_ = 0, now = 0, made = 0, under = 0; c.onGone = (_, ids) => { for (const i of ids) { expect(gone.has(i)).toBe(false); gone.add(i); } }; c.onBody = (l, here) => { if (here && !l.landed) now++; if (here) made++; };
    asker.onRound = (of, ids) => { if (first) { first = false; c.fall(of, foot, true); c.fall(of, ids.filter((i) => !foot.includes(i))); } else c.fall(of, ids); }; asker.lose('b', foot);
    const t = run(c, 60, () => { step(); most = Math.max(most, c.loose.length); let_ = Math.max(let_, now); now = 0; for (const l of c.loose) if (l.body.translation().y < floor - 1) under++; });
    const bays = g.pieces.filter((p) => p.kind !== 'rock').length, high = Math.max(...c.rubble.map((l) => l.body.translation().y)) - floor; console.log(`${name}: ${gone.size} of ${bays} pieces, ${most} loose at most, ${made} bodies made, ${let_} let go in one tick, ${c.rubble.length} left lying, ${high.toFixed(1)} m high, at rest after ${t.toFixed(1)} s`);
    expect(gone.size).toBeGreaterThan(bays * .8); expect(most).toBeLessThanOrEqual(limits.moving); expect(let_).toBeLessThanOrEqual(limits.go); expect(c.rubble.length).toBeLessThanOrEqual(limits.kept); expect(under).toBe(0); expect(c.busy).toBe(false); expect(c.loose.length).toBe(0); expect(high).toBeLessThan(16); expect(high).toBeGreaterThan(1); expect(hangs(c)).toBe(0);
  }, 120_000);
  it('what is not named stands, and is solid', async () => { const { g, floor } = door(), c = await stage(floor), top = g.pieces.flatMap((p, i) => p.kind === 'bay' && p.s >= 3 ? [i] : []), low = g.pieces.findIndex((p) => p.kind === 'bay' && p.s === 2 && top.some((i) => g.pieces[i].on.includes(g.pieces.indexOf(p)))); c.open('b', fromGraph(g)); c.fall('b', top); run(c, 30); const p = g.pieces[low], hit = c.phys.cast(p.x + p.hx + 40, p.y, p.z, -1, 0, 0, 80); expect(hit).not.toBeNull(); expect(c.opened('b')).toBe(true); });
  it('six blasts here and there: what falls lies in heaps at the foot of what stands, and none of it hangs', async () => {
    let seed = 5, lie = 0; const rnd = (): number => (seed = seed * 16807 % 2147483647) / 2147483647, { g, floor } = door(); for (let k = 0; k < 23; k++) {
      const at = g.pieces[Math.floor(rnd() * g.pieces.length)], r = 3 + rnd() * 7; if (![4, 7, 13, 14, 20, 22].includes(k)) continue; // (pieces hung after these in earlier versions)
      const c = await stage(floor, k % 3 ? LIMITS.laptop : LIMITS.phone), { asker, step } = sum(g, c); let first = true; asker.onRound = (of, ids) => { c.fall(of, ids, first); first = false; }; asker.lose('b', g.pieces.flatMap((q, i) => q.kind === 'bay' && Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z) < r ? [i] : [])); run(c, 60, step);
      lie += c.rubble.length; expect(hangs(c), `blast ${k}`).toBe(0); c.phys.world.free(); } expect(lie).toBeGreaterThan(100); }, 120_000);
  it('put back, it stands again', async () => { const { g, floor, foot } = door(), c = await stage(floor), p = g.pieces[foot[0]]; c.open('b', fromGraph(g)); c.fall('b', foot, true); run(c, 1); expect(c.phys.cast(p.x, p.y + .1, p.z, 0, -1, 0, .05)).toBeNull(); c.reset(); for (let i = 0; i < 10; i++) { c.tick(DT); c.phys.step(); } expect(c.loose.length + c.rubble.length).toBe(0); expect(c.phys.cast(p.x, p.y + p.hy + 5, p.z, 0, -1, 0, 6)).not.toBeNull(); });
});

for (const [name, limits] of Object.entries(LIMITS)) it(`${name}: twelve floors of real walls end as a heap of what they weigh, not as a house of cards`, async () => {
  // (each wall and floor is solid, the rooms between are air. Whole rooms used to come to rest one on the other, 33 to 35 m high)
  const c = await stage(0, limits), blocks: Stood['blocks'] = [], joins: [number, number][] = []; for (let f = 0; f < 12; f++) for (const u of [-4, 4]) for (const v of [-4, 4]) { const n = blocks.length, box = (x: number, h: number, z: number, hx: number, hy: number, hz: number): unknown => blocks.push({ x: 100 + u + x, y: 3 * f + h, z: v + z, hx, hy, hz, q: { x: 0, y: 0, z: 0, w: 1 }, mass: 19.2 * hx * hy * hz }); box(-3.8, 1.35, 0, .15, 1.35, 3.9); box(3.8, 1.35, 0, .15, 1.35, 3.9); box(0, 1.35, 3.8, 3.6, 1.35, .15); box(0, 2.85, 0, 3.9, .15, 3.9); joins.push([n, n + 3], [n + 1, n + 3], [n + 2, n + 3]); if (f) for (const k of [0, 1, 2]) joins.push([n - 13, n + k]); }
  c.open('b', { blocks, joins, solid: new Uint8Array(blocks.length).fill(1) }); for (let i = 0; i < blocks.length; i += 32) c.fall('b', blocks.map((_, k) => k).slice(i, i + 32)); const t = run(c, 60), mass = blocks.reduce((a, b) => a + b.mass, 0), lies = c.rubble.reduce((a, l) => a + l.mass, 0), solid = mass / 1.5 / 256, high = Math.max(...c.rubble.map((l) => l.body.translation().y));
  console.log(`${name}: ${high.toFixed(1)} m high, ${solid.toFixed(1)} if it lay straight up on its own ground, at rest after ${t.toFixed(0)} s`); expect(c.busy).toBe(false); expect(high).toBeLessThan(solid); expect(high).toBeGreaterThan(2); expect(lies).toBeGreaterThan(mass * .95);
}, 120_000);
it('a round waits for the one before to land, but not longer than half a second', async () => {
  const box = (y: number) => ({ x: 0, y, z: 0, hx: 1, hy: .5, hz: 1, q: { x: 0, y: 0, z: 0, w: 1 }, mass: 5 }); for (const [y, least, most] of [[1.6, .1, .5], [200, .5, .6]] as const) {
    const c = await stage(0), at: number[] = []; let t = 0; c.open('b', { blocks: [box(y), { ...box(5), x: 20 }], joins: [], solid: Uint8Array.of(1, 1) }); c.onGone = () => at.push(t); c.fall('b', [0]); c.fall('b', [1]); run(c, 3, () => { t += DT; }); expect(at).toHaveLength(2); expect(at[1] - at[0]).toBeGreaterThan(least - 1e-6); expect(at[1] - at[0]).toBeLessThanOrEqual(most); }
});
it('what lies on a block that goes later falls with it, and does not hang there', async () => {
  const q = { x: 0, y: 0, z: 0, w: 1 }, c = await stage(0); c.open('b', { blocks: [{ x: 0, y: 9, z: 0, hx: 4, hy: .5, hz: 4, q, mass: 60 }, { x: 0, y: 12, z: 0, hx: 1, hy: .5, hz: 1, q, mass: 9 }], joins: [], solid: Uint8Array.of(1, 1) });
  c.fall('b', [1]); run(c, 20); expect(Math.min(...c.rubble.map((l) => l.body.translation().y))).toBeGreaterThan(9); expect(hangs(c)).toBe(0); c.fall('b', [0], true); run(c, 20); expect(Math.max(...c.rubble.map((l) => l.body.translation().y))).toBeLessThan(2); expect(c.rubble.length).toBeGreaterThan(0); expect(hangs(c)).toBe(0);
});
it('falls as fast as a house, not as fast as the hero', async () => { const c = await stage(0); c.open('b', { blocks: [{ x: 0, y: 100, z: 0, hx: 1, hy: 1, hz: 1, q: { x: 0, y: 0, z: 0, w: 1 }, mass: 5 }], joins: [], solid: Uint8Array.of(1) }); c.fall('b', [0]); c.tick(DT); for (let i = 0; i < 60; i++) c.phys.step(); expect(100 - c.loose[0].body.translation().y).toBeGreaterThan(4.4); expect(100 - c.loose[0].body.translation().y).toBeLessThan(5.4); });
it('measured pieces: the boxes stand where the tester has them, turned as it has them', () => {
  const d = (JSON.parse(readFileSync(new URL('./told.json', import.meta.url), 'utf8')) as { d?: Measured }[]).flatMap((q) => q.d ? [q.d] : []); let n = 0; for (const m of d) fromMeasured(m).blocks.forEach((b, i) => { const { x, y, z, w } = b.q, R = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) expect(Math.abs(R[3 * a + c]) - Math.abs(m.rot[9 * i + 3 * a + c]!)).toBeCloseTo(0, 5); n++; }); expect(n).toBeGreaterThan(100); });
