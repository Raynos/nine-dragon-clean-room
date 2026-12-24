// The sailmakers' yard: one gets through it on foot and to the winch, whoever stands there stands on the paving and in nothing, the sails hang over his head, and the winch hoists his.
import * as THREE from 'three/webgpu';
import { describe, expect, test } from 'vitest';
import { hits } from '../../src/districts/lantern-yard/where';
import { card } from '../../src/districts/sail-yard/card';
import { Hoist, sails } from '../../src/districts/sail-yard/make';
import { people } from '../../src/districts/sail-yard/people';
import { ground, shapes } from '../../src/districts/sail-yard/shapes';
import { HOUSES, SECS, Y } from '../../src/districts/sail-yard/where';
import { zone } from '../../src/districts/sail-yard/zone';

const ALL = ground();
const near = (q: (typeof ALL)[number], x: number, z: number, r: number): boolean => { const t = q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0, dx = x - q.x, dz = z - q.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < q.hx + r && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < q.hz + r; };
const floor = (x: number, z: number): boolean => ALL.some((q) => q.tone === 'floor' && near(q, x, z, .02));
const inside = (x: number, z: number, r: number): string | undefined => { const house = Object.entries(HOUSES).find(([, h]) => hits(h, x, z, r)); if (house) return house[0]; const q = ALL.find((b) => b.tone === 'wall' && near(b, x, z, r) && b.y - b.hy < Y + 1.5 && b.y + b.hy > Y + .3); return q && `${q.x.toFixed(1)}, ${q.z.toFixed(1)}`; };
const free = (x: number, z: number, r: number, who: string): void => { expect.soft(floor(x, z), `${who}: floor at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect.soft(inside(x, z, r), `${who} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeUndefined(); };
const onFoot = (line: readonly (readonly [number, number])[], r: number, who: string): void => { line.slice(1).forEach(([bx, bz], i) => { const [ax, az] = line[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / .2); for (let k = 0; k <= n; k++) free(ax + (bx - ax) * k / n, az + (bz - az) * k / n, r, who); }); };

describe('the sailmakers\' yard', () => {
  test('through it on foot from the washers to its end, and to the winch', () => {
    onFoot([[-25, -176], [-20.4, -176.2], [-17.4, -178.4], [-5, -177.4], [1, -176.6], [6.4, -175.4], [12, -176.6], [18, -175], [24.4, -175], [25.4, -168.4], [25.4, -164.6]], .35, 'to its end'); const { x, z } = card.spots.winch!.at; onFoot([[-17.4, -178.4], [-12.4, -180.6], [x, z]], .3, 'to the winch');
  });
  test('whoever is there stands on something and in nothing', () => { for (const { id, at, role } of people.stands) { if (role === 'sitter') expect(floor(at.x, at.z), id).toBe(true); else if (role !== 'vendor') free(at.x, at.z, .12, id); } for (const { id, along } of people.rounds) onFoot(along.map((p) => [p.x, p.z] as const), .25, id); });
  test('his places are free, and so are those of the gang', () => { for (const [name, { at }] of Object.entries(card.spots)) free(at.x, at.z, .3, name); for (const c of zone.camps) for (const band of c.bands) for (const { at } of band) free(at.x, at.z, .3, c.id); });
  test('no sail comes down to his head, folded or hoisted, and the winch takes its time', () => {
    const h = new Hoist(), m = new THREE.Matrix4(), v = new THREE.Vector3(), tops: number[] = []; for (const up of [0, 1]) { h.up = up; for (const [k, { shape, at }] of sails(() => h.seen).entries()) { const p = shape.build().getAttribute('position'); let low = 99, top = 0; for (let s = 0; s < 9; s += 1.5) { at(s, m); for (let i = 0; i < p.count; i += 5) { v.fromBufferAttribute(p, i).applyMatrix4(m); low = Math.min(low, v.y - Y); top = Math.max(top, v.y - Y); } } expect(low, `sail ${k}`).toBeGreaterThan(2.3); if (k === 3) tops.push(top); } }
    expect(tops[0]).toBeLessThan(4); expect(tops[1]).toBeGreaterThan(11); h.up = 0; h.to = 1; let t = 0; for (; t < 20 && h.up < 1; t += 1 / 60) h.tick(1 / 60); expect(t).toBeCloseTo(SECS, 0);
  });
  test('what it draws', () => { const { look, lamps } = shapes({ phone: false }); let n = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet, ...sails(() => 1).map((q) => q.shape)]) n += s?.triangles ?? 0; expect(n, `${n} triangles, ${lamps.length} lamps`).toBeLessThan(400_000); });
});
