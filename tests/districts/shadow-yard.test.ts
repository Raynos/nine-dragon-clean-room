// The shadow players' yards: one gets round the house on foot from both ways in, whoever stands there stands on the paving and in nothing, and no puppet is ever seen beside the stage.
import { describe, expect, test } from 'vitest';
import { card } from '../../src/districts/shadow-yard/card';
import { people } from '../../src/districts/shadow-yard/people';
import { ground, shapes } from '../../src/districts/shadow-yard/shapes';
import { hits } from '../../src/districts/lantern-yard/where';
import * as THREE from 'three/webgpu';
import { Clock, SECS, bird, puppets } from '../../src/districts/shadow-yard/puppets';
import { HOUSES, STAGE, Y } from '../../src/districts/shadow-yard/where';
import { zone } from '../../src/districts/shadow-yard/zone';

const ALL = ground();
const near = (q: (typeof ALL)[number], x: number, z: number, r: number): boolean => { const t = q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0, dx = x - q.x, dz = z - q.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < q.hx + r && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < q.hz + r; };
const floor = (x: number, z: number): boolean => ALL.some((q) => q.tone === 'floor' && near(q, x, z, .02));
const inside = (x: number, z: number, r: number): string | undefined => { const house = Object.entries(HOUSES).find(([, h]) => hits(h, x, z, r)); if (house) return house[0]; const q = ALL.find((b) => b.tone === 'wall' && near(b, x, z, r) && b.y - b.hy < Y + 1.5 && b.y + b.hy > Y + .3); return q && `${q.x.toFixed(1)}, ${q.z.toFixed(1)}`; };
const free = (x: number, z: number, r: number, who: string): void => { expect(floor(x, z), `${who}: floor at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect(inside(x, z, r), `${who} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeUndefined(); };
const onFoot = (line: readonly (readonly [number, number])[], r: number, who: string): void => { line.slice(1).forEach(([bx, bz], i) => { const [ax, az] = line[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / .2); for (let k = 0; k <= n; k++) free(ax + (bx - ax) * k / n, az + (bz - az) * k / n, r, who); }); };

describe('the shadow players\' yards', () => {
  test('round the house on foot, from the market and from the lantern makers', () => { onFoot([[3.6, -83.6], [10.4, -84.6], [13, -90], [19.7, -90.3], [25.6, -88], [26.4, -82.6], [26.6, -78], [26.3, -73.6], [26.2, -69.8], [20, -69], [12.6, -68], [12.8, -73.6], [12.9, -78], [12.6, -82.6], [10.4, -84.6]], .35, 'the way round'); onFoot([[10.6, -67.8], [20, -69]], .35, 'the way in from the lanterns'); });
  test('whoever is there stands on something and in nothing', () => { for (const { id, at, role } of people.stands) { if (role === 'sitter') expect(floor(at.x, at.z), id).toBe(true); else if (role !== 'vendor') free(at.x, at.z, .12, id); } for (const { id, along } of people.rounds) onFoot(along.map((p) => [p.x, p.z] as const), .25, id); });
  test('his places are free, and so are those of the gang', () => { for (const [name, { at }] of Object.entries(card.spots)) free(at.x, at.z, .3, name); for (const c of zone.camps) for (const band of c.bands) for (const { at } of band) free(at.x, at.z, .3, c.id); });
  test('no puppet ever comes out beside the stage, and each is seen from the front', () => {
    const m = new THREE.Matrix4(), v = new THREE.Vector3(); for (const [k, { shape, at }] of puppets().entries()) { const p = shape.build().getAttribute('position'); for (let s = 0; s < SECS; s += .25) { at(s, m); expect(m.determinant(), `puppet ${k}`).toBeGreaterThan(0); for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m); const off = Math.abs(v.x - STAGE.x); if (off > STAGE.wings + .02) throw new Error(`puppet ${k} at ${s} s is ${off.toFixed(2)} m from the middle`); } } }
    expect(bird().length).toBe(2);
  });
  test('when he strikes the puppets stop, and they go on when it is quiet', () => {
    const c = new Clock(), run = (secs: number, blow: boolean): number => { const was = c.now; for (let s = 0; s < secs; s += 1 / 60) c.tick(1 / 60, blow); return c.now - was; };
    expect(run(2, false)).toBeGreaterThan(1.9); expect(run(.5, true)).toBeLessThan(.12); expect(run(2, false)).toBeLessThan(.01); run(2, false); expect(run(2, false)).toBeGreaterThan(1.9);
  });
  test('what it draws', () => { const { look, lamps } = shapes({ phone: false }); let n = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet, ...puppets().map((q) => q.shape)]) n += s?.triangles ?? 0; console.log(n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeLessThan(400_000); });
});
