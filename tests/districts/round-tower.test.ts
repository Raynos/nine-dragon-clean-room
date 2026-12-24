// The round tower's upper galleries (src/districts/round-tower): nobody and nothing stands in something solid, the stair's landings stay free, the plumb line swings clear of the stair and of the scrap yard's
// crane, and it costs what it may.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { card } from '../../src/districts/round-tower/card';
import { people } from '../../src/districts/round-tower/people';
import { hangs, line } from '../../src/districts/round-tower/plumb';
import { ground, shapes } from '../../src/districts/round-tower/shapes';
import { GATES, LAMPS, on, PLUMB } from '../../src/districts/round-tower/where';
import { zone } from '../../src/districts/round-tower/zone';
import { CRANE, Y as YARD } from '../../src/districts/scrap-yard/where';
import { RINGS, TOWER } from '../../src/districts/tower-rail';

const walls = ground().filter((s) => s.tone !== 'floor'), rings = Object.values(RINGS), apart = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);
const into = (p: Vec, r: number): boolean => walls.some((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, x = p.x - b.x, z = p.z - b.z; return Math.abs(x * Math.cos(a) - z * Math.sin(a)) < b.hx + r && Math.abs(x * Math.sin(a) + z * Math.cos(a)) < b.hz + r && b.y + b.hy > p.y + .3 && b.y - b.hy < p.y + 1.8; });

it('puts nobody into something solid, and everybody on a gallery', () => {
  for (const [name, p] of [...people.stands.map((q) => [q.id, q.at] as const), ...Object.entries(card.spots).map(([n, q]) => [n, q.at] as const), ...zone.jobs.map((j) => [j.id, j.at] as const)]) {
    expect(into(p, .22), name).toBe(false); const r = Math.hypot(p.x - TOWER.x, p.z - TOWER.z); expect(r, name).toBeGreaterThan(TOWER.rail + .5); expect(r, name).toBeLessThan(24.7); expect(rings.some((q) => Math.abs(q.y - p.y) < .1), name).toBe(true);
  }
});
it('leaves the landings free, and has its lanterns and its gates elsewhere', () => {
  for (const { y, landings } of rings.filter((q) => q.y >= 100)) for (const [deg] of landings) {
    for (const r of [19, 20, 20.6, 21.4, 22.4, 23.4]) expect(into(on(deg, r, y), .3), `${y} m, ${deg} degrees, ${r}`).toBe(false);
    for (const l of LAMPS) if (l.y === y) for (const at of l.at) expect(apart(at, deg), `${y} m, lantern at ${at}`).toBeGreaterThan(14); for (const [gy, at] of GATES) if (gy === y) expect(apart(at, deg)).toBeGreaterThan(20);
  }
});
it('has a line that swings clear of the stair and the crane, stiff and in its own time', () => {
  const m = new THREE.Matrix4(), tip = new THREE.Vector3(), top = new THREE.Vector3(); let far = 0, low = 1e9;
  for (let s = 0; s < 1000; s += .5) { hangs(s, m); expect(m.determinant()).toBeCloseTo(1, 5); tip.set(0, -PLUMB.long, 0).applyMatrix4(m); top.set(0, 0, 0).applyMatrix4(m); expect(top.y).toBeCloseTo(PLUMB.y, 5); expect(tip.distanceTo(top)).toBeCloseTo(PLUMB.long, 3); far = Math.max(far, Math.hypot(tip.x - TOWER.x, tip.z - TOWER.z)); low = Math.min(low, tip.y); }
  expect(far).toBeGreaterThan(3); expect(far).toBeLessThan(6); expect(low).toBeGreaterThan(YARD + CRANE.high + 8); expect(Math.abs(PLUMB.secs - 2 * Math.PI * Math.sqrt(PLUMB.long / 9.81))).toBeLessThan(.2); expect(line().triangles).toBeLessThan(12_000);
});
it('is drawn by the worker, and costs little', async () => {
  const made = await shapes({ phone: false }), { look, lamps, solids, prints } = made; expect(() => structuredClone({ lamps, solids, prints, ground: made.ground })).not.toThrow();
  const n = [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods].reduce((q, s) => q + (s?.triangles ?? 0), 0); console.log('triangles', n, 'lamps', lamps!.length); expect(n).toBeLessThan(250_000); for (const l of lamps!) expect(l.at.every(Number.isFinite)).toBe(true);
}, 60_000);
