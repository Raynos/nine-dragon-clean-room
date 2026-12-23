import { describe, expect, it } from 'vitest';
import { card } from '../../src/districts/hum-street/card';
import { load } from '../../src/districts/hum-street/look';
import { finds } from '../../src/districts/hum-street/finds';
import { hooks } from '../../src/districts/hum-street/hooks';
import { anchorOf } from '../../src/zone/hooks';
import { people } from '../../src/districts/hum-street/people';
import { AWAY, BRIDGE, CART, GATE, over } from '../../src/districts/hum-street/bridge-where';
import { zone } from '../../src/districts/hum-street/zone';
import { BAYS, EDGE, FLOOR, FROM, FRONT, HALVES, IN, LANDING, LINK } from '../../src/districts/hum-street/where';

const made = load({ phone: false });
/** along the Gauge's bridge, away from the landing, and to its side */
const onIt = (x: number, z: number): { t: number; o: number } => { const a = BRIDGE.turn * Math.PI / 180, dx = x - BRIDGE.at[0], dz = z - BRIDGE.at[2]; return { t: Math.cos(a) * dx - Math.sin(a) * dz, o: Math.sin(a) * dx + Math.cos(a) * dz }; };
describe('Hum Street', () => {
  it('is light enough for a phone and has no point without a place', async () => {
    const { look } = await made, all = [...Object.values(look!.shapes), look!.green, look!.cloth, look!.awnings, look!.goods, look!.wet], n = all.reduce((sum, s) => sum + (s?.triangles ?? 0), 0);
    expect(n).toBeGreaterThan(80_000); expect(n).toBeLessThan(420_000);
    for (const s of all) if (s?.triangles) expect(s.build().getAttribute('position').array.every(Number.isFinite)).toBe(true);
  });
  it('stands on its own rib, between the bridge and the stair', async () => {
    const at = (await made).look!.shapes['hum-street']!.build().getAttribute('position'); const off: string[] = [];
    for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = at.getZ(i); if (!(x > FRONT - EDGE - 1.2 && x < FRONT + 8.1 && z > FROM + LANDING.from - 1.2 && z < FROM + 46.5) && !(z < FROM + .4 && x > 65 && x < 84) && !(Math.abs(onIt(x, z).o) < BRIDGE.half + .5 && onIt(x, z).t > BRIDGE.from - 2.6 && onIt(x, z).t < BRIDGE.to + 1)) off.push(`${(z - FROM).toFixed(1)} on, ${(FRONT - x).toFixed(1)} out, ${(at.getY(i) - FLOOR).toFixed(1)} up`); } expect([...new Set(off)]).toEqual([]);
  });
  it('leaves two metres free from end to end', async () => {
    const solids = (await made).ground!.solids!.filter((b) => !b.edge && !b.rot); for (let z = FROM + 1; z < FROM + 45; z += .25) { const s = z - FROM, gap = s > LINK.from - .3 && s < LINK.to + .3; let best = 0, run = 0; for (let out = 0; out < EDGE; out += .05) { const x = FRONT - out, shut = solids.some((b) => Math.abs(b.x - x) < b.hx && Math.abs(b.z - z) < b.hz && b.y + b.hy > FLOOR + .1 && b.y - b.hy < FLOOR + 1.8); run = shut ? 0 : run + .05; best = Math.max(best, run); } expect(best, `${s.toFixed(1)} m on`).toBeGreaterThan(gap ? 2.3 : 2.05); }
  });
  it('puts every spot on a floor, clear of what stands there', async () => {
    const solids = (await made).ground!.solids!.filter((b) => !b.edge && !b.rot); for (const [name, { at }] of Object.entries(card.spots)) { const s = at.z - FROM, out = FRONT - at.x; if (at.x < FRONT - LANDING.far) continue; /* (on the bridge: the next one) */ const north = s > LANDING.from && s < LANDING.to; expect(north || HALVES.some((h) => s > h.from && s < h.to) || (s > LINK.from && s < LINK.to), name).toBe(true); expect(out, name).toBeLessThan(north ? LANDING.far : EDGE); expect(solids.some((b) => Math.abs(b.x - at.x) < b.hx + .3 && Math.abs(b.z - at.z) < b.hz + .3 && b.y + b.hy > FLOOR + .1), name).toBe(/-keeper$|-set$/.test(name)); }
  });
  it('has a tea cart on the bridge: he has room before its counter, she between it and the rail, and the planks beside it stay free', async () => {
    const [him, her] = (['tea', 'tea-keeper'] as const).map((k) => ({ ...onIt(card.spots[k]!.at.x, card.spots[k]!.at.z), y: card.spots[k]!.at.y })), mid = (CART.from + CART.to) / 2; expect(zone.keepers).toContain('tea');
    for (const p of [him!, her!]) { expect(Math.abs(p.t - mid)).toBeLessThan(.4); expect(Math.abs(p.y - over(0, 0)[1])).toBeLessThan(.1); } expect(CART.near - him!.o).toBeGreaterThan(.4); expect(CART.near - him!.o).toBeLessThan(.7);
    expect(her!.o - CART.far).toBeGreaterThan(.25); expect(BRIDGE.half - her!.o).toBeGreaterThan(.3); expect(CART.near + BRIDGE.half).toBeGreaterThan(3);
    for (const p of people.stands) { const q = onIt(p.at.x, p.at.z); expect(Math.hypot(q.t - him!.t, q.o - him!.o), p.id).toBeGreaterThan(1.2); }
  });
  it('has people who stand and walk where there is floor, clear of what stands there', async () => {
    const solids = (await made).ground!.solids!.filter((b) => !b.edge && !b.rot), bad: string[] = [], shut = (await made).ground!.solids!.filter((b) => !b.edge && b.rot && b.y + b.hy > FLOOR + .3), look = (id: string, at: { x: number; z: number }, inside: boolean) => { const { t, o } = onIt(at.x, at.z); if (at.x < FRONT - LANDING.far) { if (Math.abs(o) > BRIDGE.half - .6 || t < BRIDGE.from - .5 || t > GATE - 12) bad.push(`${id}: not on the bridge before the crew`); if (shut.some((b) => { const q = onIt(b.x, b.z); return Math.abs(t - q.t) < b.hx + .25 && Math.abs(o - q.o) < b.hz + .25; })) bad.push(`${id}: in something on the bridge`); return; } const s = at.z - FROM, out = FRONT - at.x, gap = s > LINK.from && s < LINK.to, north = s > LANDING.from + .2 && s < LANDING.to - .2; if ((s < 0 && !north) || s > 45.3 || out > (north ? LANDING.far : gap ? LINK.far : EDGE) - .2 || (gap && out < LINK.near + .2)) bad.push(`${id}: no floor at ${s.toFixed(1)}`); if (!inside && solids.some((b) => Math.abs(b.x - at.x) < b.hx + .15 && Math.abs(b.z - at.z) < b.hz + .15 && b.y + b.hy > FLOOR + .1 && b.y - b.hy < FLOOR + 1.8)) bad.push(`${id}: in something at ${s.toFixed(1)}`); };
    for (const p of people.stands) look(p.id, p.at, p.at.x > FRONT || p.role === 'sitter');
    for (const r of people.rounds) for (let i = 1; i < r.along.length; i++) for (let u = 0; u <= 1; u += .1) { const a = r.along[i - 1]!, b = r.along[i]!; look(r.id, { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }, false); }
    expect([...new Set(bad)]).toEqual([]); expect(new Set([...people.stands, ...people.rounds].map((p) => p.id)).size).toBe(people.stands.length + people.rounds.length);
  });
  it('lets him in from the bridge over the landing and the grating, and no further than the hall\u2019s door', async () => {
    const solids = (await made).ground!.solids!.filter((b) => !b.edge && !b.rot), at = (s: number, out: number): boolean => solids.some((b) => Math.abs(b.x - (FRONT - out)) < b.hx + .3 && Math.abs(b.z - (FROM + s)) < b.hz + .3 && b.y + b.hy > FLOOR + .2 && b.y - b.hy < FLOOR + 1.8), shut: string[] = [];
    for (const [a, b] of [[[-7.37, 9.6], [-7.4, 1.8]], [[-7.4, 1.8], [2, 1.8]], [[-7.4, 1.8], [-5.9, -.6]], [[-7.4, 1.8], [-8.6, -.5]]] as const) for (let u = 0; u <= 1; u += .02) { const s = a[0] + (b[0] - a[0]) * u, out = a[1] + (b[1] - a[1]) * u; if (at(s, out)) shut.push(`${s.toFixed(1)}, ${out.toFixed(1)}`); }
    expect(shut).toEqual([]); for (let out = 0; out < EDGE; out += .2) expect(at(45.2, out), `${out}`).toBe(true); expect(IN.to).toBe(0);
  });
  it('carries him over both gratings, under which the city has nothing', async () => {
    const solids = (await made).ground!.solids!.filter((b) => !b.edge && !b.rot), holes: string[] = []; for (const g of [IN, LINK]) for (let s = g.from; s <= g.to; s += .1) for (const out of [g.near + .1, (g.near + g.far) / 2, g.far - .1]) if (!solids.some((b) => Math.abs(b.x - (FRONT - out)) <= b.hx && Math.abs(b.z - (FROM + s)) <= b.hz && Math.abs(b.y + b.hy - FLOOR) < .03)) holes.push(`${s.toFixed(1)}, ${out.toFixed(1)}`);
    expect(holes).toEqual([]);
  });
  it('lets him from the landing on to the bridge, past the half-built gate, and up to its shutter; and nowhere over its rails', async () => {
    const solids = (await made).ground!.solids!.filter((b) => b.y + b.hy > FLOOR + .3 && b.y - b.hy < FLOOR + 1.8), man = .3, seen = new Set<string>(), next: [number, number][] = [[0, 0]], way = card.ways![0]!, end = onIt(way.at.x, way.at.z); let far = -99, off = '';
    expect(Math.abs(end.o)).toBeLessThan(.01); expect(way.facing).toBeCloseTo(AWAY); expect(way.wide / 2).toBeGreaterThan(BRIDGE.half - man);
    const free = (x: number, z: number): boolean => solids.every((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(Math.cos(a) * dx - Math.sin(a) * dz) >= b.hx + man || Math.abs(Math.sin(a) * dx + Math.cos(a) * dz) >= b.hz + man; });
    while (next.length) { const [i, j] = next.pop()!, x = FRONT - 5 + i * .2, z = FROM - 7.4 + j * .2, key = `${i},${j}`; if (seen.has(key) || x > FRONT || (x > 66 && z > FROM + LANDING.to + 1) || !free(x, z)) continue; const { t, o } = onIt(x, z); if (t > end.t - .5) continue; seen.add(key); const landing = x > FRONT - LANDING.far - .1 && z > FROM + LANDING.from - .1; if (!landing && Math.abs(o) > BRIDGE.half) { off = `${t.toFixed(1)}, ${o.toFixed(1)}`; break; } far = Math.max(far, t); next.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
    expect(off).toBe(''); expect(far).toBeGreaterThan(end.t - 1); expect(GATE).toBeGreaterThan(BRIDGE.from + 12);
  });
  it('has the crew and the patrol on the bridge, clear of what lies there, and the patrol all the way', async () => {
    const solids = (await made).ground!.solids!.filter((b) => !b.edge && b.rot && b.y + b.hy > FLOOR + .2), bad: string[] = []; let n = 0; const look = (name: string, x: number, z: number): void => { const { t, o } = onIt(x, z); n++; if (Math.abs(o) > BRIDGE.half - .5 || t < BRIDGE.from || t > BRIDGE.to) bad.push(`${name} beside it: ${t.toFixed(1)}, ${o.toFixed(1)}`); for (const b of solids) { const q = onIt(b.x, b.z); if (Math.abs(t - q.t) < b.hx + .4 && Math.abs(o - q.o) < b.hz + .4) bad.push(`${name} in something: ${t.toFixed(1)}, ${o.toFixed(1)}`); } };
    for (const c of zone.camps.slice(1)) for (const b of c.bands) for (const { at } of b) for (let u = 0; u <= (c.walks ? 1 : 0); u += .1) look(c.id, at.x + (c.walks?.by.x ?? 0) * u, at.z + (c.walks?.by.z ?? 0) * u);
    expect(bad).toEqual([]); expect(n).toBeGreaterThan(20); expect(over(0, 0)[1]).toBeCloseTo(FLOOR + LANDING.up);
  });
  it('keeps the lens out of the bay behind the gap, and no other place on the way', async () => {
    const lens = (await made).look!.lens!, held = (q: number, out: number, up: number): boolean => lens.some((b) => Math.abs(b.x - (FRONT - out)) < b.hx + .2 && Math.abs(b.y - FLOOR - up) < b.hy + .2 && Math.abs(b.z - FROM - q) < b.hz + .2);
    for (const q of [25.4, 27, 28.3]) for (const up of [1, 2, 3.6]) { expect(held(q, -.62, up)).toBe(true); expect(held(q, LINK.near, up)).toBe(false); }
  });
  it('lands him and lays its finds on free ground', async () => {
    const solids = (await made).ground!.solids!.filter((b) => !b.edge && !b.rot), bad: string[] = [];
    const looks = (id: string, { x, y, z }: { x: number; y: number; z: number }, wide: number): void => {
      const s = z - FROM, street = y < FLOOR + .3 && (HALVES.some((h) => s > h.from + wide && s < h.to - wide) || (s > LANDING.from && s < LANDING.to)), top = solids.some((b) => Math.abs(b.x - x) < b.hx - .05 && Math.abs(b.z - z) < b.hz - .05 && Math.abs(b.y + b.hy - y) < .2);
      if (!street && !top) bad.push(`${id}: no floor`); if (solids.some((b) => Math.abs(b.x - x) < b.hx + wide && Math.abs(b.z - z) < b.hz + wide && b.y + b.hy > y + .25 && b.y - b.hy < y + 1.6)) bad.push(`${id}: in something`);
    };
    for (const h of hooks) looks(h.id, anchorOf(h, 'x').land, .42); for (const f of [...finds.views, ...finds.hidden]) looks(f.id, f.on!.at, .2); expect(bad).toEqual([]); expect(finds.hidden.length).toBe(6);
  });
  it('has twelve fronts, side by side', () => { expect(BAYS.length).toBe(12); for (const [i, q] of BAYS.entries()) if (i && q.from !== LINK.to) expect(q.from).toBe(BAYS[i - 1]!.to); });
});
