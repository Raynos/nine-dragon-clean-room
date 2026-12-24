// The lantern makers' yards: one gets once round the house on foot and through the great lantern, and whoever stands there stands on the paving and in nothing.
import { describe, expect, test } from 'vitest';
import { card } from '../../src/districts/lantern-yard/card';
import { people } from '../../src/districts/lantern-yard/people';
import { ground, shapes } from '../../src/districts/lantern-yard/shapes';
import { CORDS, GREAT, HOUSES, Y, hits, tower } from '../../src/districts/lantern-yard/where';
import { zone } from '../../src/districts/lantern-yard/zone';

const ALL = ground();
const near = (q: (typeof ALL)[number], x: number, z: number, r: number): boolean => { const t = q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0, dx = x - q.x, dz = z - q.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < q.hx + r && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < q.hz + r; };
const floor = (x: number, z: number): boolean => ALL.some((q) => q.tone === 'floor' && near(q, x, z, .02));
const inside = (x: number, z: number, r: number): string | undefined => { const house = Object.entries(HOUSES).find(([, h]) => hits(h, x, z, r)); if (house) return house[0]; if (z > tower(x) - r) return 'the tower'; const q = ALL.find((b) => b.tone === 'wall' && near(b, x, z, r) && b.y - b.hy < Y + 1.5 && b.y + b.hy > Y + .3); return q && `${q.x.toFixed(1)}, ${q.z.toFixed(1)}`; };
const free = (x: number, z: number, r: number, who: string): void => { expect(floor(x, z), `${who}: floor at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect(inside(x, z, r), `${who} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeUndefined(); };
const onFoot = (line: readonly (readonly [number, number])[], r: number, who: string): void => { line.slice(1).forEach(([bx, bz], i) => { const [ax, az] = line[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az) / .2); for (let k = 0; k <= n; k++) free(ax + (bx - ax) * k / n, az + (bz - az) * k / n, r, who); }); };

describe('the lantern makers\' yards', () => {
  test('once round the house, through the great lantern, on foot', () => { const run = zone.jobs.find((j) => j.id === 'lantern-yard.round')!; expect(run).toBeTruthy(); onFoot([[-2.8, -76.4], [-2.8, -67], [-9.4, -65.8], [-12.5, -58.4], [-12.5, -47.6], [-9.2, -48.4], [-6, -51.4], [3.4, -54.8], [4.6, -60], [4.4, -65], [-1, -66.6]], .4, 'the way round'); });
  test('and past the great lantern on both sides', () => { for (const e of [-1, 1]) onFoot([[GREAT.x + e * 3.2, GREAT.z + 4.4], [GREAT.x + e * 3.2, GREAT.z - 3.4]], .35, 'beside it'); });
  test('whoever is there stands on something and in nothing', () => { for (const { id, at, role } of people.stands) { if (role === 'sitter') expect(floor(at.x, at.z), id).toBe(true); else free(at.x, at.z, .12, id); } for (const { id, along } of people.rounds) onFoot(along.map((p) => [p.x, p.z] as const), .25, id); });
  test('his places are free, and so are those of the gang', () => { for (const [name, { at }] of Object.entries(card.spots)) free(at.x, at.z, .3, name); for (const c of zone.camps) for (const band of c.bands) for (const { at } of band) free(at.x, at.z, .3, c.id); });
  test('no lantern hangs before the lens', () => { for (const [ax, az, bx, bz, up] of CORDS) expect(up - Math.hypot(bx - ax, bz - az) * .055, `the cord at ${ax}, ${az}`).toBeGreaterThan(4); });
  test('what it draws', () => { const { look, lamps } = shapes({ phone: false }); let n = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; console.log(n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeLessThan(400_000); });
});
