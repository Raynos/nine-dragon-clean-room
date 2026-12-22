// The heap that a house leaves for good (B10a): one shape on every device, a way over it that he can walk, everything that fell inside its yard
// and nothing beyond. The broken examples: a yard that isn't told lets pieces out, and steps laid as steep as the heap can't be climbed.
import RAPIER from '@dimforge/rapier3d-compat';
import { describe, expect, it } from 'vitest';
import { M } from '../../src/metrics';
import { G_PLATFORM, G_PLAYER, G_WORLD, Physics } from '../../src/core/physics';
import { Collapse, LIMITS, type Limits, type Stood } from '../../src/fall/collapse';
import { atMouth, passage, RISE, steps, surface, top, type Mound } from '../../src/fall/mound';

const DT = 1 / 60, TURN = 30, A = TURN * Math.PI / 180;
/** a heap of 7 m against a cliff that runs out at its front, turned by 30 degrees. `first`: how high it begins there */
const heap = (first = 0): Mound => { const nu = 25, nv = 15; return { x: 0, z: 0, turn: TURN, base: 0, cell: 1, u: -12, v: -7, nu, nv, h: Array.from({ length: nu * nv }, (_, j) => Math.round(100 * Math.min(7, first + .6 * Math.floor(j / nu)))), way: { u: 2, from: -7, to: 6.9, wide: 1.8 } }; };
/** a tower of rooms: walls and floors of a metre's thickness and less, `n` storeys of 3 m */
const tower = (n: number): Stood => { const blocks: Stood['blocks'] = [], joins: [number, number][] = [], q = { x: 0, y: Math.sin(A / 2), z: 0, w: Math.cos(A / 2) }, put = (u: number, y: number, v: number, hx: number, hy: number, hz: number): number => blocks.push({ x: u * Math.cos(A) + v * Math.sin(A), y, z: v * Math.cos(A) - u * Math.sin(A), hx, hy, hz, q, mass: 8 * hx * hy * hz * 2.4 }) - 1; let under: number[] = [];
  for (let s = 0; s < n; s++) { const walls = [-9, -3, 3, 9].map((u) => put(u, s * 3 + 1.4, 0, .2, 1.4, 5)); walls.forEach((w) => under.forEach((f) => joins.push([f, w]))); under = [-6, 0, 6].map((u, i) => { const f = put(u, s * 3 + 2.9, 0, 2.95, .1, 5); joins.push([walls[i], f], [walls[i + 1], f]); return f; }); } return { blocks, joins, solid: new Uint8Array(blocks.length).fill(1) }; };
const drop = async (limits: Limits, yard: boolean, seed = 0, EDGE = 12, mound = heap()): Promise<{ phys: Physics; c: Collapse; past: number; ever: number; fastest: number; out: number; mounds: number[]; cleared: number }> => {
  // the house on a terrace that ends so far in front of its middle; beyond, 60 m down
  const phys = await Physics.create(); phys.addStatic([{ x: 0, y: -1, z: 0, hx: 40, hy: 1, hz: EDGE }, { x: 0, y: -61, z: 0, hx: 200, hy: 1, hz: 200 }]); const what = { ...tower(12), ...(yard ? { yard: [[0, 1, EDGE - 1], [0, -1, EDGE - 1]] as [number, number, number][] } : {}), mound }, c = new Collapse(phys, limits), mounds: number[] = []; let cleared = 0; c.onMound = (_, k) => mounds.push(k); c.onClear = () => { cleared++; };
  c.open('t', what); let ever = 0, fastest = 0, out = 0, n = 0; const was = new Map<number, { x: number; y: number; z: number; n: number }>(); for (let s = 0; s < 12; s++) c.fall('t', what.blocks.flatMap((_, i) => Math.floor(i / 7) === (s + seed) % 12 ? [i] : []), false);
  // (every body in every tick, as the picture shows them, those that sink into the heap too)
  for (let t = 0; t < 90 && (c.busy || t < .5); t += DT, n++) { c.tick(DT); for (const l of [...c.loose, ...c.rubble]) { const p = { ...l.body.translation(), n }, w = was.get(l.id); if (w && w.n === n - 1) fastest = Math.max(fastest, Math.hypot(p.x - w.x, p.y - w.y, p.z - w.z) / DT); was.set(l.id, p); if (p.y < -3 || Math.abs(p.z) > EDGE) ever++; out = Math.max(out, Math.hypot(p.x, p.z)); } phys.step(); }
  return { phys, c, past: [...c.rubble, ...c.loose].filter((l) => { const p = l.body.translation(); return Math.abs(p.z) > EDGE || p.y < -3; }).length, ever, fastest, out, mounds, cleared };
};

/** he walks from place to place (u, v) as src/actors/mover.ts moves him: how many of them he reaches in so many seconds each, and where he ends */
const walk = (phys: Physics, from: [number, number, number], to: [number, number][], seconds = 9): { reached: number; u: number; v: number; y: number } => {
  const at = (u: number, v: number): [number, number] => [u * Math.cos(A) + v * Math.sin(A), v * Math.cos(A) - u * Math.sin(A)], [x, z] = at(from[0], from[1]), him = phys.capsule(x, from[2] + .05 + M.bodyRadius + M.bodyHalfHeight, z, M.bodyHalfHeight, M.bodyRadius, G_PLAYER, G_WORLD | G_PLATFORM), o = { x: 0, y: 0, z: 0 }; phys.step(); let v = 0, on = false, n = 0, left = 0;
  for (; n < to.length && left < 60 * seconds; left++) { const t = him.body.translation(), [a, b] = at(...to[n]), far = Math.hypot(a - t.x, b - t.z); if (far < .4) { n++; left = 0; continue; } const dx = (a - t.x) / far, dz = (b - t.z) / far, want = 2.5 * DT, was = on; v = was ? 0 : v - 30 * DT; on = phys.move(him, dx * want, was ? 0 : v * DT, dz * want, o); if (was && Math.hypot(o.x, o.z) < want * .5) phys.stepUp(him, dx, dz, o); him.body.setNextKinematicTranslation({ x: t.x + o.x, y: t.y + o.y, z: t.z + o.z }); phys.step(); }
  const t = him.body.translation(); return { reached: n, u: t.x * Math.cos(A) - t.z * Math.sin(A), v: t.x * Math.sin(A) + t.z * Math.cos(A), y: t.y - M.bodyRadius - M.bodyHalfHeight };
};

describe('the heap that stays', () => {
  it('is where its numbers say, turned as they are, and its triangles look up', () => { const m = heap(), s = surface(m); for (let i = 0; i < s.verts.length; i += 3 * 7) { const x = s.verts[i], z = s.verts[i + 2], y = top(m, x * .999, z * .999); if (y !== null) expect(Math.abs(y - s.verts[i + 1])).toBeLessThan(.05); }
    for (let i = 0; i < s.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => 3 * s.idx[i + k]), v = s.verts; expect((v[b + 2] - v[a + 2]) * (v[c] - v[a]) - (v[b] - v[a]) * (v[c + 2] - v[a + 2])).toBeGreaterThan(0); } expect(top(m, 50, 0)).toBeNull(); });
  it('has a way over it: every step 0.30 m, none under the rubble, and wide enough to stand on', () => { const m = heap(), w = steps(m); expect(w.length).toBeGreaterThan(12); const tops = w.map((b) => b.y + b.hy); tops.forEach((y, i) => { if (i) expect(y - tops[i - 1]).toBeCloseTo(RISE, 6); expect(2 * w[i].hz).toBeGreaterThan(M.bodyRadius); const g = top(m, w[i].x, w[i].z); expect(g).not.toBeNull(); expect(y).toBeGreaterThanOrEqual(g! - .01); }); expect(RISE).toBeLessThan(M.stepHeight); });
  it('has a way in: open above at first, then under a roof, high enough for him all along, and he comes out at its end by walking', async () => {
    const m: Mound = { ...heap(), mouth: { u0: -4, u1: -2, v0: 1, v1: 3, deep: 4, fall: .7, high: 2.2 } }, phys = await Physics.create(); phys.addStatic([{ x: 0, y: -1, z: 0, hx: 60, hy: 1, hz: 60 }]); phys.addStatic(passage(m).map(({ q, ...b }) => ({ ...b, rot: q })), surface(m)); phys.step(); const at = (u: number, v: number): { x: number; z: number } => ({ x: u * Math.cos(A) + v * Math.sin(A), z: v * Math.cos(A) - u * Math.sin(A) });
    for (const u of [-3.6, -3, -2.4]) for (const v of [1.2, 2, 2.8, 3.2, 4, 4.7]) { const p = at(u, v), floor = 4.8 - .7 * (v - 1), up = phys.cast(p.x, floor + .5, p.z, 0, 1, 0, 30), down = phys.cast(p.x, floor + .5, p.z, 0, -1, 0, 3); expect(down && .5 - down.t).toBeCloseTo(0, 1); if (v < 3) expect(up).toBeNull(); else { expect(up!.t + .5).toBeGreaterThan(2.1); expect(floor + .5 + up!.t).toBeLessThan(top(m, p.x, p.z)!); } }
    expect(atMouth(m, at(-3, 2).x, at(-3, 2).z)).toBe(true); expect(atMouth(m, at(0, 2).x, at(0, 2).z)).toBe(false); expect(surface(m).idx.length).toBe(surface(heap()).idx.length - 4 * 6); // four squares of a metre
    const from = at(-3, 0), him = phys.capsule(from.x, 4.4 + M.bodyRadius + M.bodyHalfHeight, from.z, M.bodyHalfHeight, M.bodyRadius, G_PLAYER, G_WORLD | G_PLATFORM), o = { x: 0, y: 0, z: 0 }; let on = false, v = 0; for (let i = 0; i < 180; i++) { v = on ? 0 : v - 30 * DT; on = phys.move(him, 2.5 * Math.sin(A) * DT, on ? 0 : v * DT, 2.5 * Math.cos(A) * DT, o); const t = him.body.translation(); him.body.setNextKinematicTranslation({ x: t.x + o.x, y: t.y + o.y, z: t.z + o.z }); phys.step(); }
    const t = him.body.translation(); expect(t.x * Math.sin(A) + t.z * Math.cos(A)).toBeGreaterThan(4.3); expect(t.y - M.bodyRadius - M.bodyHalfHeight).toBeLessThan(2.8);
  });
  it('he can walk up the way; and not steps three times as high, nor a heap that begins a metre high (the broken examples)', async () => {
    const climb = async (tall: number, first = 0): Promise<number> => { const m = heap(first), phys = await Physics.create(); phys.addStatic([{ x: 0, y: -1, z: 0, hx: 60, hy: 1, hz: 60 }]); const way = steps(m), at = (v: number): { x: number; z: number } => ({ x: 2 * Math.cos(A) + v * Math.sin(A), z: v * Math.cos(A) - 2 * Math.sin(A) }); phys.addStatic(way.map(({ q, ...b }, i) => { const y = Math.ceil((i + 1) / tall) * tall * RISE; const over = m.base + b.y + b.hy - (i + 1) * RISE; return { ...b, y: (y + over) / 2, hy: (y + over) / 2, rot: q }; }));
      const from = at(-9), him = phys.capsule(from.x, .05 + M.bodyRadius + M.bodyHalfHeight, from.z, M.bodyHalfHeight, M.bodyRadius, G_PLAYER, G_WORLD | G_PLATFORM), o = { x: 0, y: 0, z: 0 }; phys.step(); let v = 0, on = false, high = 0; const dx = 2.5 * Math.sin(A) * DT, dz = 2.5 * Math.cos(A) * DT, want = 2.5 * DT;
      // (as src/actors/mover.ts moves him: nothing presses him into the floor, and a step is felt out)
      for (let i = 0; i < 60 * 7; i++) { const was = on; v = was ? 0 : v - 30 * DT; on = phys.move(him, dx, was ? 0 : v * DT, dz, o); if (was && Math.hypot(o.x, o.z) < want * .5) phys.stepUp(him, dx / want, dz / want, o); const t = him.body.translation(); him.body.setNextKinematicTranslation({ x: t.x + o.x, y: t.y + o.y, z: t.z + o.z }); phys.step(); high = Math.max(high, him.body.translation().y); } return high - M.bodyRadius - M.bodyHalfHeight; };
    expect(await climb(1)).toBeGreaterThan(5); expect(await climb(3)).toBeLessThan(1); expect(await climb(1, 1)).toBeLessThan(5);
  }, 60_000);
  for (const [name, limits] of Object.entries(LIMITS)) it(`${name}: what falls stays in its yard, is never shown faster than its fall, and the same heap is left, in eight falls`, async () => {
    for (const seed of [0, 1, 2, 3, 4, 5, 7, 9]) { const r = await drop(limits, true, seed); expect(r.past).toBe(0); expect(r.ever).toBe(0); expect(r.fastest).toBeLessThan(Math.sqrt(2 * 9.81 * 36) + 3); expect(r.c.busy).toBe(false); expect(r.mounds.at(-1)).toBe(1); expect(r.mounds.every((k, i) => !i || k > r.mounds[i - 1])).toBe(true);
      // what still shows lies on the heap, not in the air and not deep inside
      const m = heap(); for (const l of r.c.rubble) { const t = l.body.translation(), y = top(m, t.x, t.z); if (y !== null) expect(t.y).toBeLessThan(y + 1.2); } }
  }, 180_000);
  // The heap alone was always free. With what fell on it, two beams lay across the Red Door's way at the height of his chest
  for (const [name, limits] of Object.entries(LIMITS)) it(`${name}: no rubble bars the way over it, nor the way in beside it, in eight falls`, async () => {
    const m: Mound = { ...heap(), mouth: { u0: -2, u1: 0, v0: 1, v1: 3, deep: 4, fall: .7, high: 2.2 } }, shut: string[] = []; let shown = 0, dust = 0;
    for (const seed of [0, 1, 2, 3, 4, 5, 7, 9]) { const { phys, c, cleared } = await drop(limits, true, seed, 12, m); shown += c.rubble.length; dust += cleared;
      const up = walk(phys, [2, -8.5, 0], [[2, -6], [2, 0], [2, 6.4]]); if (up.reached < 3) shut.push(`${seed}: on the way he stops at v ${up.v.toFixed(1)}, ${up.y.toFixed(1)} m up`);
      const p = steps(m).find((s) => s.x * Math.sin(A) + s.z * Math.cos(A) > -.4)!, into = walk(phys, [2, -.3, p.y + p.hy + .1], [[-1, 0], [-1, 4]]); if (into.reached < 2) shut.push(`${seed}: into the opening he stops at u ${into.u.toFixed(1)} v ${into.v.toFixed(1)}`); phys.world.free(); }
    expect(shut).toEqual([]); expect(shown).toBeGreaterThan(40); expect(dust).toBeGreaterThan(0); // (what made way said so: it goes in dust)
  }, 180_000);
  // What is laid to rest glides through whatever stands: slabs came through the walls of the room at the Red Door's stair in 6 of 6 falls
  for (const [name, limits] of Object.entries(LIMITS)) it(`${name}: nothing comes into a room where people shelter while the house falls above it; and it does when the room isn't told (the broken example)`, async () => {
    const box = { x: 0, y: 4.3, z: 0, hx: 2.2, hy: 1.1, hz: 2, q: { x: 0, y: Math.sin(A / 2), z: 0, w: Math.cos(A / 2) } }, by = [5, 8, 9, 12];
    const inside = async (told: boolean, seed: number): Promise<{ inn: number; rest: number }> => { const phys = await Physics.create(); phys.addStatic([{ x: 0, y: -1, z: 0, hx: 60, hy: 1, hz: 60 }]); const what: Stood = { ...tower(12), ...(told ? { rooms: [{ b: box, by }] } : {}) }, c = new Collapse(phys, limits), shape = new RAPIER.Cuboid(box.hx, box.hy, box.hz), inn = new Set<number>(); c.open('t', what);
      for (let s = 0; s < 9; s++) c.fall('t', what.blocks.flatMap((_, i) => i >= 21 && Math.floor(i / 7) % 9 === (s + seed) % 9 ? [i] : []), false);
      for (let k = 0; k < 60 * 90 && (c.busy || k < 30); k++) { c.tick(DT); phys.step(); const mine = new Map([...c.loose, ...c.rubble].map((l) => [l.body.handle, l.id])); phys.world.intersectionsWithShape(box, box.q, shape, (o) => { const l = mine.get(o.parent()?.handle ?? -1); if (l !== undefined) inn.add(l); return true; }); }
      const rest = c.rubble.length; expect(by.some((i) => c.gone('t')[i])).toBe(false); phys.world.free(); return { inn: inn.size, rest }; };
    let open = 0; for (const seed of [0, 2, 5]) { open += (await inside(false, seed)).inn; const r = await inside(true, seed); expect(r.inn).toBe(0); expect(r.rest).toBeGreaterThan(10); } expect(open).toBeGreaterThan(0);
  }, 180_000);
  it('without a yard they do go over the edge (the broken example)', async () => { expect((await drop(LIMITS.laptop, false, 0, 9)).ever).toBeGreaterThan(0); }, 120_000);
  it('says what still stands over the heap: a wall that no fall took with it, though every loose piece lies as it should (the broken example), and nothing once that goes too', async () => {
    const phys = await Physics.create(); phys.addStatic([{ x: 0, y: -1, z: 0, hx: 60, hy: 1, hz: 60 }]); const what = { ...tower(5), mound: heap() }, c = new Collapse(phys, LIMITS.laptop), wall = [0, 7, 14, 21, 28], rest = what.blocks.flatMap((_, i) => wall.includes(i) ? [] : [i]), still = (): void => { for (let k = 0; k < 60 * 90 && (c.busy || k < 30); k++) { c.tick(DT); phys.step(); } };
    c.open('t', what); expect(c.above('t').length).toBeGreaterThan(20); c.fall('t', rest); still(); expect(c.above('t').length).toBeGreaterThan(0); expect(c.above('t').every((i) => wall.includes(i))).toBe(true); c.fall('t', wall); still(); expect(c.above('t')).toEqual([]); phys.world.free();
  }, 60_000);
  it('a save that says it is down brings the heap back, solid, with nothing falling', async () => { const phys = await Physics.create(); phys.addStatic([{ x: 0, y: -1, z: 0, hx: 60, hy: 1, hz: 60 }]); const what = { ...tower(3), mound: heap() }, c = new Collapse(phys); let k = 0; c.onMound = (_, g) => { k = g; }; c.ready('t', what); c.without('t', what.blocks.map((_, i) => i)); for (let i = 0; i < 20; i++) { c.tick(DT); phys.step(); } expect(k).toBe(1); expect(c.busy).toBe(false); const hit = phys.cast(0, 20, 0, 0, -1, 0, 40); expect(hit && 20 - hit.t).toBeGreaterThan(4); });
});
