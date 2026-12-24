// The floating market: whoever is on it stands on something and in nothing, one gets over it on foot from one quay to the other and onto every boat, and out of the water everywhere.
import { describe, expect, test } from 'vitest';
import { card } from '../../src/districts/floating-market/card';
import { hull } from '../../src/districts/floating-market/flats';
import { people } from '../../src/districts/floating-market/people';
import { ground, shapes } from '../../src/districts/floating-market/shapes';
import { BASIN, BED, CANAL, DECK, FERRY, FLATS, onFlat, OUTS, Y } from '../../src/districts/floating-market/where';
import { M } from '../../src/metrics';

const ALL = ground(), near = (q: (typeof ALL)[number], x: number, z: number, r: number): boolean => Math.abs(x - q.x) < q.hx + r && Math.abs(z - q.z) < q.hz + r;
const floor = (x: number, z: number, y: number): boolean => ALL.some((q) => q.tone === 'floor' && near(q, x, z, .02) && Math.abs(q.y + q.hy - y) < .14);
const inside = (x: number, z: number, y: number, r: number): string | undefined => { const q = ALL.find((b) => b.tone === 'wall' && !b.edge && near(b, x, z, r) && b.y + b.hy > y + .3 && b.y - b.hy < y + 1.5); return q && `${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}`; };
const onFoot = (line: readonly (readonly [number, number])[]): void => { line.forEach(([ax, az], i) => { const b = line[i + 1]; if (!b) return; const n = Math.ceil(Math.hypot(b[0] - ax, b[1] - az) / .2); for (let k = 0; k <= n; k++) { const x = ax + (b[0] - ax) * k / n, z = az + (b[1] - az) * k / n; expect(floor(x, z, Y) || floor(x, z, DECK), `floor at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect(inside(x, z, DECK, .32), `free at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeUndefined(); } }); };
describe('the floating market', () => {
  test('from quay to quay over the way', () => { onFoot([[-19, -78.4], [-7.8, -78.4], [-7.8, -94.1], [-14.3, -94.1], [-14.3, -106.4]]); });
  test('on every boat there is a free end to step on', () => { for (const f of FLATS) { const [x, z] = onFlat(f, 0, -f[7] * (f[3] / 2 - .4)); expect(floor(x, z, DECK), f[0]).toBe(true); expect(inside(x, z, DECK, .2), f[0]).toBeUndefined(); } });
  test('whoever is there stands on something, and in nothing', () => { for (const { id, at, role } of people.stands.filter((s) => s.at.y < Y + 1)) { expect(floor(at.x, at.z, at.y), id).toBe(true); if (role !== 'sitter') expect(inside(at.x, at.z, at.y, .1), id).toBeUndefined(); } for (const { along } of people.rounds) onFoot(along.map((p) => [p.x, p.z] as const)); });
  test('his places are free', () => { for (const [name, { at }] of Object.entries(card.spots)) { expect(ALL.some((q) => q.tone === 'floor' && near(q, at.x, at.z, 0) && Math.abs(q.y + q.hy - at.y) < .2), name).toBe(true); expect(inside(at.x, at.z, at.y, .3), name).toBeUndefined(); } });
  test('out of the water one gets everywhere: by a jump onto any deck, and up five steps in the canal and the basin', () => { expect(Y - BED).toBeLessThan(M.designLedgeJump); expect(OUTS.length).toBeGreaterThan(3); for (const [x, z] of OUTS) expect([BASIN, CANAL].some((b) => x > b.x0 - .1 && x < b.x1 + .1 && z > b.z0 - .1 && z < b.z1 + .1)).toBe(true); });
  test('what it draws', () => { const { look, lamps } = shapes({ phone: false }); let n = FLATS.reduce((sum, f, k) => sum + hull(f, k).triangles, 0); for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; console.log(n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeLessThan(430_000); expect(lamps.length).toBeLessThan(180); });
  test('nothing stands between him and the raft: a lamp post did, and a thumb pushed him against it', () => { for (const m of [FERRY.west, FERRY.east]) for (let x = m - 1.7; x <= m + 1.3; x += .1) for (let z = -79; z <= -77; z += .2) expect(inside(x, z, Y, .25), `landing at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeUndefined(); });
  test('the raft lies in open water at both landings, and between them', () => { for (let x = FERRY.west; x <= FERRY.east; x += .5) for (const q of ALL) if (Math.abs(q.x - x) < q.hx + FERRY.long / 2 && Math.abs(q.z - FERRY.z) < q.hz + FERRY.wide / 2 && q.y + q.hy > DECK - .3 && q.y - q.hy < DECK + 1.6) throw new Error(`at ${x.toFixed(1)}: ${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}`); });
});
