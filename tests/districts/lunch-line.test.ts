// The lunch line (src/districts/lunch-line): nobody stands or walks in something solid, the tins hang over everybody's head and never stop short of their sheds, the road's wall is open where his way goes
// through, and it costs what it may.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/lunch-line/card';
import { movers } from '../../src/districts/lunch-line/moving';
import { people } from '../../src/districts/lunch-line/people';
import { ground, shapes } from '../../src/districts/lunch-line/shapes';
import { FRONTS, LINE, NORTH, SHED, SOUTH, WAY, Y } from '../../src/districts/lunch-line/where';
import { zone } from '../../src/districts/lunch-line/zone';
import { ground as road } from '../../src/districts/north-road/shapes';

const walls = [...ground().filter((s) => s.tone !== 'floor'), ...road().filter((s) => s.tone !== 'floor')];
const into = (p: Vec, r: number, list: readonly Solid[] = walls): Solid | undefined => list.find((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, x = p.x - b.x, z = p.z - b.z; return Math.abs(x * Math.cos(a) - z * Math.sin(a)) < b.hx + r && Math.abs(x * Math.sin(a) + z * Math.cos(a)) < b.hz + r && b.y + b.hy > p.y + .3 && b.y - b.hy < p.y + 1.8; });
const along = (line: readonly Vec[], r: number): string[] => line.slice(1).flatMap((b, i) => Array.from({ length: 21 }, (_, k): Vec => { const a = line[i]!, t = k / 20; return { x: a.x + (b.x - a.x) * t, y: a.y, z: a.z + (b.z - a.z) * t }; }).filter((p) => into(p, r)).map((p) => `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`));
const indoors = (p: { x: number; z: number }): boolean => FRONTS.some(([x, a, b]) => p.z < a && p.z > b && p.x < x + .2);

it('puts nobody into something solid, and lets everybody by, through both openings in the road\'s wall', () => {
  expect(people.stands.filter((p) => p.seat === undefined && into(p.at, .2)).map((p) => p.id)).toEqual([]); expect(people.stands.filter((p) => indoors(p.at)).map((p) => p.id)).toEqual([]); for (const r of people.rounds) expect(along(r.along, .25), r.id).toEqual([]); for (const [name, { at }] of Object.entries(card.spots)) { expect(into(at, .3), name).toBeUndefined(); expect(indoors(at), name).toBe(false); }
  for (const c of zone.camps) for (const f of c.bands.flat()) { expect(into(f.at, .4), `${c.id} ${f.at.x}, ${f.at.z}`).toBeUndefined(); expect(f.own, c.id).toBeDefined(); expect(f.at.x > c.box!.min.x && f.at.x < c.box!.max.x && f.at.z > c.box!.min.z && f.at.z < c.box!.max.z, `${f.at.x}, ${f.at.z}`).toBe(true); }
  for (const way of [WAY, SOUTH, NORTH]) expect(along(way.map(([x, z]) => ({ x, y: Y, z })), .42)).toEqual([]);
});
it('moves its tins over everybody\'s head, from inside one shed into the other, without a gap', () => {
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), all = movers().slice(0, 3); for (const t of [0, 3.3, 7.1, 9.9, 55]) {
    let low = 1e9; const z: number[] = []; for (const q of all) { q.at(t, m); q.shape.build().computeBoundingBox(); const box = q.shape.build(); const p = box.getAttribute('position'); let near = -1e9, far = 1e9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); low = Math.min(low, v.y); near = Math.max(near, v.z); far = Math.min(far, v.z); } z.push(near, far); }
    expect(low).toBeGreaterThan(Y + 2.9); expect(Math.max(...z)).toBeLessThan(LINE.from + SHED.hz * 2); expect(Math.max(...z)).toBeGreaterThan(LINE.from - LINE.every); expect(Math.min(...z)).toBeLessThan(LINE.to + LINE.every); expect(Math.min(...z)).toBeGreaterThan(LINE.to - SHED.hz * 2);
  }
});
it('is drawn by the worker, and costs little', async () => {
  const made = await shapes({ phone: false }), { look, lamps, solids, prints } = made; expect(() => structuredClone({ lamps, solids, prints, ground: made.ground })).not.toThrow();
  const n = [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods].reduce((q, s) => q + (s?.triangles ?? 0), 0), goes = movers().reduce((q, m) => q + m.shape.triangles, 0); console.log('triangles', n, 'moving', goes, 'lamps', lamps!.length); expect(n).toBeLessThan(200_000); expect(goes).toBeLessThan(40_000); for (const l of lamps!) expect(l.at.every(Number.isFinite)).toBe(true);
}, 60_000);
