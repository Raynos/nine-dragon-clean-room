// The noodle makers' yard: one gets through it on foot from all four ways in and between the curtains, whoever stands there stands on the paving and in nothing, and the noodles never swing into his way.
import * as THREE from 'three/webgpu';
import { describe, expect, test } from 'vitest';
import { hits } from '../../src/districts/lantern-yard/where';
import { card } from '../../src/districts/noodle-yard/card';
import { curtains, rope } from '../../src/districts/noodle-yard/make';
import { people } from '../../src/districts/noodle-yard/people';
import { ground, shapes } from '../../src/districts/noodle-yard/shapes';
import { HOUSES, Y } from '../../src/districts/noodle-yard/where';
import { zone } from '../../src/districts/noodle-yard/zone';

const ALL = ground();
const near = (q: (typeof ALL)[number], x: number, z: number, r: number): boolean => { const t = q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0, dx = x - q.x, dz = z - q.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < q.hx + r && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < q.hz + r; };
const floor = (x: number, z: number): boolean => ALL.some((q) => q.tone === 'floor' && near(q, x, z, .02));
const inside = (x: number, z: number, r: number): string | undefined => { const house = Object.entries(HOUSES).find(([, h]) => hits(h, x, z, r)); if (house) return house[0]; const q = ALL.find((b) => b.tone === 'wall' && near(b, x, z, r) && b.y - b.hy < Y + 1.5 && b.y + b.hy > Y + .3); return q && `${q.x.toFixed(1)}, ${q.z.toFixed(1)}`; };
const free = (x: number, z: number, r: number, who: string): void => { expect.soft(floor(x, z), `${who}: floor at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect.soft(inside(x, z, r), `${who} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeUndefined(); };
const onFoot = (line: readonly (readonly [number, number])[], r: number, who: string): void => { line.slice(1).forEach(([bx, bz], i) => { const [ax, az] = line[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / .2); for (let k = 0; k <= n; k++) free(ax + (bx - ax) * k / n, az + (bz - az) * k / n, r, who); }); };

describe('the noodle makers\' yard', () => {
  test('through it on foot from all its ways in, and between the curtains', () => {
    onFoot([[8.2, -101.6], [10.6, -103.2], [18, -106], [26.6, -107.6], [31.6, -102], [44.6, -101.4], [51, -101.2]], .35, 'from the market'); onFoot([[41.2, -101.4], [42.4, -105.4], [54.4, -105.4], [54.2, -101.6]], .35, 'between the curtains');
    onFoot([[51, -101.2], [52.05, -100], [52, -96], [51.4, -93.7], [50.6, -91.4], [46.4, -88.8], [44.9, -84.6], [44.9, -78.4], [49.6, -76.4], [52, -70], [51.8, -62.1]], .35, 'to the carousel'); onFoot([[35.4, -90.2], [43.4, -90.15], [46.4, -88.8]], .3, 'from behind the play'); onFoot([[37.8, -69.4], [44, -71.6], [47, -73], [49.6, -76.4]], .35, 'from the shadow players in the south');
  });
  test('whoever is there stands on something and in nothing', () => { for (const { id, at, role } of people.stands) { if (role === 'sitter') expect(floor(at.x, at.z), id).toBe(true); else if (role !== 'vendor') free(at.x, at.z, .12, id); } for (const { id, along } of people.rounds) onFoot(along.map((p) => [p.x, p.z] as const), .25, id); });
  test('his places are free, and so are those of the gang', () => { for (const [name, { at }] of Object.entries(card.spots)) free(at.x, at.z, .3, name); for (const c of zone.camps) for (const band of c.bands) for (const { at } of band) free(at.x, at.z, .3, c.id); });
  test('the noodles sway by a hand\'s breadth and never touch the ground', () => {
    const m = new THREE.Matrix4(), v = new THREE.Vector3(); for (const [k, { shape, at }] of curtains().entries()) { const p = shape.build().getAttribute('position'); at(0, m); const was = Array.from({ length: p.count }, (_, i) => v.fromBufferAttribute(p, i).applyMatrix4(m).clone()); let far = 0, low = 9; for (let s = 0; s < 12; s += .5) { at(s, m); for (let i = 0; i < p.count; i += 7) { v.fromBufferAttribute(p, i).applyMatrix4(m); far = Math.max(far, v.distanceTo(was[i]!)); low = Math.min(low, v.y - Y); } } expect(far, `curtain ${k}`).toBeLessThan(.25); expect(low, `curtain ${k}`).toBeGreaterThan(.3); }
  });
  test('what it draws', () => { const { look, lamps } = shapes({ phone: false }); let n = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet, ...curtains().map((q) => q.shape), rope().shape]) n += s?.triangles ?? 0; expect(n, `${n} triangles, ${lamps.length} lamps`).toBeLessThan(400_000); });
});
