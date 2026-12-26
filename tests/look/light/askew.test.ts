// A lamp close before a wall that stands askew: its light lay on it in teeth and claws, for to the light the wall was a flight of blocks (New Tower's passage, 26 December 2026).
import { expect, it, vi } from 'vitest';
import { LAMP } from '../../../src/look/light/bake';
import { Boxes, upright, type Turned } from '../../../src/look/light/boxes';
import { Askews, askews, lookRound, reaches } from '../../../src/look/light/round';

const all = (solids: readonly Turned[]): Float32Array => { const g = askews(solids); let r = g.next(); while (!r.done) r = g.next(); return r.value; };
type At = readonly [number, number, number];
/** a wall of 20 m by 5 whose face is at z = 0 in its own frame, turned by so many degrees; and how to get from there into the world */
const wall = (deg: number, deep = 1): { solid: Turned; out: (p: At) => At } => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), out = ([x, y, z]: At): At => [x * c + z * s, y, z * c - x * s], [x, y, z] = out([0, 2.5, -deep]); return { solid: { x, y, z, hx: 10, hy: 2.5, hz: deep, yaw: a }, out }; };
/** the share of its face within 5 m of the lamp that the lamp reaches */
function lit(deg: number, off: number, told: boolean): number {
  const { solid, out } = wall(deg), [x, y, z] = out([-4, 2.8, off]), map = lookRound(new Boxes(upright([solid])), x, y, z, 9, told ? new Askews(all([solid])) : undefined); let n = 0, on = 0;
  for (let u = -8.9; u < 1; u += .25) for (let h = .2; h < 5; h += .25) { if (Math.hypot(u + 4, h - 2.8) > 5) continue; const p = out([u, h, .04]); n++; if (reaches(map, p[0] - x, p[1] - y, p[2] - z) > .5) on++; } return on / n;
}
it('lets a lamp light the wall it hangs before, however that stands', () => {
  for (const deg of [11.25, -11.25, 30, 45, 71]) for (const off of [.4, .75, 1.3]) expect(lit(deg, off, true), `${deg} degrees, ${off} m before it`).toBeGreaterThan(.97); expect(lit(11.25, .75, false), 'cut into pieces a third of it stays dark').toBeLessThan(.75);
});
it('lets nothing through it, nor through the corner where two of them meet', () => {
  const a = wall(20, .1), b = wall(110, .1), [cx, , cz] = a.out([10, 0, 0]), e = b.out([-10, 0, 0]), other: Turned = { ...b.solid, x: b.solid.x + cx - e[0], z: b.solid.z + cz - e[2] }, solids = [a.solid, other], walls = all(solids); expect(walls).toHaveLength(16);
  for (const near of [9.5, 9, 7]) { const [x, y, z] = a.out([near, 2, .5]), map = lookRound(new Boxes(upright(solids)), x, y, z, 8, new Askews(walls)); for (let u = near - 3; u <= 10.1; u += .1) { const p = a.out([u, 2, -2.2]); expect(reaches(map, p[0] - x, p[1] - y, p[2] - z), `behind it at ${u.toFixed(1)}`).toBeLessThan(.5); } }
});
it('leaves walls that stand straight or slope, short ones, and those far from the lamp as they were', () => {
  expect(all([{ x: 0, y: 0, z: 0, hx: 5, hy: 2, hz: .1 }, { x: 0, y: 0, z: 0, hx: 5, hy: 2, hz: .1, yaw: Math.PI / 2 }, { x: 0, y: 0, z: 0, hx: .6, hy: 2, hz: .6, yaw: .5 }, { x: 0, y: 0, z: 0, hx: 5, hy: .1, hz: 1, rot: { x: .2, y: 0, z: 0, w: Math.sqrt(.96) } }])).toHaveLength(0);
  const { solid, out } = wall(30), [x, y, z] = out([0, 2, 3]), boxes = new Boxes(upright([solid])); expect(lookRound(boxes, x, y, z, 9, new Askews(all([solid])))).toEqual(lookRound(boxes, x, y, z, 9));
});
it('finds in its columns every wall that a lamp can be close to, and none for a lamp outside of them all', () => {
  const solids: Turned[] = Array.from({ length: 400 }, (_, i) => ({ x: Math.sin(i * 7.1) * 240, y: Math.sin(i * 3.3) * 100, z: Math.cos(i * 5.7) * 240, hx: 1 + i % 23, hy: 2, hz: .1 + i % 3, yaw: .1 + i * .37 })), list = new Askews(all(solids)), w = list.walls;
  for (let i = 0; i < 400; i++) { const x = Math.sin(i * 1.9) * 250, z = Math.cos(i * 2.3) * 250, has = new Set(list.at(x, z)); for (let o = 0; o < w.length; o += 8) { const dx = x - w[o]!, dz = z - w[o + 2]!, u = Math.abs(dx * w[o + 6]! - dz * w[o + 7]!) - w[o + 3]!, v = Math.abs(dx * w[o + 7]! + dz * w[o + 6]!) - w[o + 5]!; if (Math.hypot(Math.max(0, u), Math.max(0, v)) < 1.6) expect(has.has(o)).toBe(true); } }
  expect(list.at(900, 0)).toHaveLength(0); expect(new Askews(new Float32Array(0)).at(3, 3)).toHaveLength(0);
});
it('reaches the thread that makes the shade maps, and the last list of walls counts', async () => {
  const said: { did: string; map: Float32Array }[] = [], g = globalThis as unknown as { onmessage: ((e: { data: unknown }) => void) | null }; vi.stubGlobal('onmessage', null); vi.stubGlobal('self', { location: { href: 'x' } }); vi.stubGlobal('postMessage', (m: (typeof said)[number]) => { said.push(m); });
  try {
    await import('../../../src/look/light/worker'); const { solid, out } = wall(30), at = out([0, 2, .6]).map(Math.fround) as unknown as At, boxes = upright([solid]), lamps = new Float32Array(LAMP), small = { cell: 2, nx: 4, ny: 4, nz: 4 }; lamps.set([...at, 8, 1, 1, 1, 0]);
    const cut = [...lookRound(new Boxes(boxes), ...at, 8)], whole = [...lookRound(new Boxes(boxes), ...at, 8, new Askews(all([solid])))]; expect(cut).not.toEqual(whole);
    for (const aside of [false, true]) {
      const tells = (q: object): void => { g.onmessage!({ data: aside ? { ...q, aside } : q }); }, asks = (): number[] => { tells({ do: 'round', lamps: [0], at: [...at] }); return [...said.at(-1)!.map]; };
      tells({ do: 'open', age: 1, fine: small, coarse: small, boxes: boxes.slice(), lamps: lamps.slice(), quick: true }); expect(asks(), 'not told yet').toEqual(cut); tells({ do: 'askew', walls: all([solid]) }); expect(asks(), aside ? 'aside' : 'its own thread').toEqual(whole); tells({ do: 'askew', walls: new Float32Array(0) }); expect(asks(), 'gone').toEqual(cut);
    }
  } finally { vi.unstubAllGlobals(); }
});
