import { describe, expect, it } from 'vitest';
import { card } from '../../src/districts/hum-street/card';
import { load } from '../../src/districts/hum-street/look';
import { people } from '../../src/districts/hum-street/people';
import { BAYS, EDGE, FLOOR, FROM, FRONT, HALVES, LINK } from '../../src/districts/hum-street/where';

const made = load({ phone: false });
describe('Hum Street', () => {
  it('is light enough for a phone and has no point without a place', async () => {
    const { look } = await made, all = [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods, look!.wet], n = all.reduce((sum, s) => sum + (s?.triangles ?? 0), 0);
    expect(n).toBeGreaterThan(80_000); expect(n).toBeLessThan(420_000);
    for (const s of all) if (s?.triangles) expect(s.build().getAttribute('position').array.every(Number.isFinite)).toBe(true);
  });
  it('stands on its own rib, between the bridge and the stair', async () => {
    const at = (await made).look!.shapes['hum-street']!.build().getAttribute('position'); const off: string[] = [];
    for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = at.getZ(i); if (!(x > FRONT - EDGE - 1.2 && x < FRONT + 8.1 && z > FROM - 1.2 && z < FROM + 46.5)) off.push(`${(z - FROM).toFixed(1)} on, ${(FRONT - x).toFixed(1)} out, ${(at.getY(i) - FLOOR).toFixed(1)} up`); } expect([...new Set(off)]).toEqual([]);
  });
  it('leaves two metres free from end to end', async () => {
    const solids = (await made).ground!.solids!; for (let z = FROM + 1; z < FROM + 45; z += .25) { const s = z - FROM, gap = s > LINK.from - .3 && s < LINK.to + .3; let best = 0, run = 0; for (let out = 0; out < EDGE; out += .05) { const x = FRONT - out, shut = solids.some((b) => Math.abs(b.x - x) < b.hx && Math.abs(b.z - z) < b.hz && b.y + b.hy > FLOOR + .1 && b.y - b.hy < FLOOR + 1.8); run = shut ? 0 : run + .05; best = Math.max(best, run); } expect(best, `${s.toFixed(1)} m on`).toBeGreaterThan(gap ? 2.3 : 2.05); }
  });
  it('puts every spot on a floor, clear of what stands there', async () => {
    const solids = (await made).ground!.solids!; for (const [name, { at }] of Object.entries(card.spots)) { const s = at.z - FROM, out = FRONT - at.x; expect(HALVES.some((h) => s > h.from && s < h.to) || (s > LINK.from && s < LINK.to), name).toBe(true); expect(out, name).toBeLessThan(EDGE); expect(solids.some((b) => Math.abs(b.x - at.x) < b.hx + .3 && Math.abs(b.z - at.z) < b.hz + .3 && b.y + b.hy > FLOOR + .1), name).toBe(false); }
  });
  it('has people who stand and walk where there is floor, clear of what stands there', async () => {
    const solids = (await made).ground!.solids!, bad: string[] = [], look = (id: string, at: { x: number; z: number }, inside: boolean) => { const s = at.z - FROM, out = FRONT - at.x, gap = s > LINK.from && s < LINK.to; if (s < 0 || s > 45.3 || out > (gap ? LINK.far : EDGE) - .2 || (gap && out < LINK.near + .2)) bad.push(`${id}: no floor at ${s.toFixed(1)}`); if (!inside && solids.some((b) => Math.abs(b.x - at.x) < b.hx + .15 && Math.abs(b.z - at.z) < b.hz + .15 && b.y + b.hy > FLOOR + .1 && b.y - b.hy < FLOOR + 1.8)) bad.push(`${id}: in something at ${s.toFixed(1)}`); };
    for (const p of people.stands) look(p.id, p.at, p.at.x > FRONT || p.role === 'sitter');
    for (const r of people.rounds) for (let i = 1; i < r.along.length; i++) for (let u = 0; u <= 1; u += .1) { const a = r.along[i - 1]!, b = r.along[i]!; look(r.id, { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }, false); }
    expect([...new Set(bad)]).toEqual([]); expect(new Set([...people.stands, ...people.rounds].map((p) => p.id)).size).toBe(people.stands.length + people.rounds.length);
  });
  it('has twelve fronts, side by side', () => { expect(BAYS.length).toBe(12); for (const [i, q] of BAYS.entries()) if (i && q.from !== LINK.to) expect(q.from).toBe(BAYS[i - 1]!.to); });
});
