import { describe, expect, it } from 'vitest';
import { card } from '../../src/districts/the-well/card';
import { load } from '../../src/districts/the-well/look';
import { people } from '../../src/districts/the-well/people';
import { ringRooms } from '../../src/districts/the-well/rooms-open';
import { ROPES, heightOf, landingAt } from '../../src/districts/the-well/ropes';
import well from '../../src/districts/the-well/well.json';
import { AT, LIFT, RAD, braced } from '../../src/districts/the-well/where';
import { zone } from '../../src/districts/the-well/zone';
import rows from '../../src/zone/city/cuts/878defec.json';
import { roomOfRow, type Row } from '../../src/zone/city/cuts';
import { inside, withRooms } from '../../src/zone/city/district';

const looks = await load({ phone: false });
interface Box { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { y: number; w: number } }
// (with the city's own walls, which the street's list doesn't hold)
const whole: readonly Box[] = [...(looks.ground!.solids as readonly Box[]), ...(well.boxes as unknown as number[][]).filter((b) => b.length === 7 && b[1]! + b[4]! / 2 > 0.21).map(([x, y, z, l, h, w, deg]) => ({ x: x!, y: y!, z: z!, hx: l! / 2, hy: h! / 2, hz: w! / 2, rot: { y: Math.sin((deg! * RAD) / 2), w: Math.cos((deg! * RAD) / 2) } }))];
// (with its rooms open, as the game has it)
const solids: readonly Box[] = (withRooms({ solids: [], ground: { solids: whole }, at: AT } as never, (rows as unknown as Row[]).map(roomOfRow).filter((r) => r.group === 'the-well')) as unknown as { ground: { solids: readonly Box[] } }).ground.solids;
// and its slanting legs and struts: is a man there closer to one than `r`, anywhere between knee and head?
const bars = (well.rails as number[][]).filter((b) => Math.min(b[6]!, b[7]!) > 0.2 && !braced(b));
const leans = (at: { x: number; y: number; z: number }, r: number): number[] | undefined => bars.find(([ax, ay, az, bx, by, bz, t]) => { const d = [bx! - ax!, by! - ay!, bz! - az!], l = d[0]! ** 2 + d[1]! ** 2 + d[2]! ** 2; for (let h = 0.35; h < 1.5; h += 0.1) { const p = [at.x - AT.x - ax!, at.y - AT.y + h - ay!, at.z - AT.z - az!], k = Math.max(0, Math.min(1, (p[0]! * d[0]! + p[1]! * d[1]! + p[2]! * d[2]!) / l)); if (Math.hypot(p[0]! - k * d[0]!, p[1]! - k * d[1]!, p[2]! - k * d[2]!) < r + t! / 2) return true; } return false; });
/** how deep a man of .3 m stands in a solid at that point, city metres; 0: free */
const blocked = (at: { x: number; y: number; z: number }, r = 0.28, /** they sit: what they sit on, in an open room, is solid too */ sits = false): Box | number[] | undefined => leans(at, r) ?? solids.find((b) => {
  if (sits && (b as { inside?: true }).inside) return false;
  const x = at.x - AT.x - b.x, y = at.y - AT.y + 0.9 - b.y, z = at.z - AT.z - b.z, a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, u = x * Math.cos(a) - z * Math.sin(a), w = x * Math.sin(a) + z * Math.cos(a);
  return Math.hypot(Math.max(0, Math.abs(u) - b.hx), Math.max(0, Math.abs(w) - b.hz)) < r && Math.abs(y) < b.hy + 0.85;
});
describe('The Well', () => {
  it('costs what a district may', () => { const n = Object.values(looks.look!.shapes!).reduce((sum, s) => sum + s.triangles, 0) + looks.look!.wet!.triangles; console.log('triangles', n, 'lamps', looks.lamps!.length, 'solids', solids.length); expect(n).toBeLessThan(1_500_000); });
  it('has every named spot and everybody of its people free of walls', () => {
    for (const [name, m] of Object.entries(card.spots)) if (!name.endsWith('-keeper')) expect.soft([name, blocked(m.at)]).toEqual([name, undefined]);
    for (const c of zone.camps) for (const f of c.bands.flat()) expect.soft([c.id, blocked(f.at, 0.4)]).toEqual([c.id, undefined]);
    for (const p of people.stands) expect.soft([p.id, blocked(p.at, 0.15, 'seat' in p && !!p.seat)]).toEqual([p.id, undefined]);
    for (const p of people.rounds) for (const q of p.stops ?? []) expect.soft([p.id, q.at < p.along.length]).toEqual([p.id, true]);
    for (const p of people.rounds) p.along.forEach((q, i) => { const o = p.along[i + 1] ?? q; for (let k = 0; k <= 10; k++) expect.soft([p.id, i, k, blocked({ x: q.x + ((o.x - q.x) * k) / 10, y: q.y + ((o.y - q.y) * k) / 10, z: q.z + ((o.z - q.z) * k) / 10 }, 0.2)]).toEqual([p.id, i, k, undefined]); });
  });
  it('keeps every way out free, up to 6 m deep and as wide as its shutter', () => {
    for (const w of card.ways!) for (let d = 0.6; d <= Math.min(6, w.wide); d += 0.6) for (let u = 0.6 - w.wide / 2; u <= w.wide / 2 - 0.6; u += 0.6) { const s = Math.sin(w.facing), c = Math.cos(w.facing); expect.soft([w.to, d, u, blocked({ x: w.at.x - s * d + c * u, y: w.at.y + 0.05, z: w.at.z - c * d - s * u })]).toEqual([w.to, d, u, undefined]); }
  });
  it('keeps the spot at which the Night Market opens its floor over the stair', () => { expect(card.spots['stair-head']).toBeDefined(); });
  it('lets a player through everywhere along the street', () => {
    const way = [[-1, 36.6], [-12, 36.4], [-36, 36.35], [-41, 36.9], [-44.6, 37.6], [-46.1, 38.2], [-48, 38.75], [-50.2, 38.15], [-52, 37.1], [-63, 36.7], [-72, 36.4], [-80, 38], [-96, 38]].map(([deg, r]) => ({ x: AT.x + r! * Math.sin(deg! * RAD), y: AT.y + 0.05, z: AT.z + r! * Math.cos(deg! * RAD) })), bend = (i: number, k: number) => ({ x: way[i]!.x + ((way[i + 1]!.x - way[i]!.x) * k) / 20, y: AT.y + 0.05, z: way[i]!.z + ((way[i + 1]!.z - way[i]!.z) * k) / 20 });
    for (let i = 0; i < way.length - 1; i++) for (let k = 0; k <= 20; k++) expect.soft([i, k, blocked(bend(i, k), 0.36)]).toEqual([i, k, undefined]);
  });
  it('has the city take out the two braces across the street, and no other bar', () => {
    const taken = (well.rails as number[][]).filter(([ax, ay, az, bx, by, bz, high, across]) => { const r = Math.hypot(bx! - ax!, by! - ay!, bz! - az!, across!) / 2; return card.gone!.some((b) => inside({ x: AT.x + (ax! + bx!) / 2, y: AT.y + (ay! + by!) / 2, z: AT.z + (az! + bz!) / 2, hx: r, hy: high! / 2, hz: r }, b)); });
    expect(taken.map((b) => b[6])).toEqual([0.3, 0.3]); expect((well.rails as number[][]).filter((b) => braced(b))).toEqual(taken);
  });
  it('lets him get up far from the toll men, with room for himself and the lens', () => {
    const { at } = card.spots.rise!; for (const c of zone.camps) for (const f of c.bands.flat()) expect(Math.hypot(f.at.x - at.x, f.at.z - at.z)).toBeGreaterThan(40);
    for (let d = 0; d <= 4; d += 0.5) expect.soft([d, blocked({ ...at, z: at.z + d }, 0.5)]).toEqual([d, undefined]);
  });
  it('keeps the lens out of what hangs over the street, but leaves it room behind him', () => {
    const lens = looks.look!.lens!; /* (one more for each open room of the rings, its tin or cloth; and what hangs before rope-burn's door, read from the drawing: 45) */ expect(lens.length).toBeLessThan(80 + ringRooms().length + 50); expect(looks.look!.lens!.length).toBeGreaterThan(ringRooms().length);
    // nowhere along the street's middle is it shut in at the height it stands at behind him, 1.9 m
    for (let deg = 4; deg > -100; deg -= 2) { const r = deg > -70 ? 36.4 : 39, x = r * Math.sin(deg * RAD), z = r * Math.cos(deg * RAD); expect.soft([deg, lens.find((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, X = x - b.x, Z = z - b.z; return Math.abs(X * Math.cos(a) - Z * Math.sin(a)) < b.hx + 0.25 && Math.abs(X * Math.sin(a) + Z * Math.cos(a)) < b.hz + 0.25 && Math.abs(1.9 - b.y) < b.hy + 0.2; })]).toEqual([deg, undefined]); }
  });
  it('leaves the lens room behind him on the way to the bag behind the chandler', () => {
    // as he walks it: in beside the shop, round its corner, along its back
    for (const [x, z] of [[-14.1, 36.4], [-13.9, 38.4], [-15.1, 40.8], [-15.4, 43], [-13.6, 43.3]] as const) expect.soft([x, z, looks.look!.lens!.find((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, X = x - b.x, Z = z - b.z; return Math.abs(X * Math.cos(a) - Z * Math.sin(a)) < b.hx + 0.3 && Math.abs(X * Math.sin(a) + Z * Math.cos(a)) < b.hz + 0.3 && Math.abs(1.9 - b.y) < b.hy + 0.2; })]).toEqual([x, z, undefined]);
  });
  it('leaves Mrs Yiu’s column free from top to bottom', () => { for (const r of ROPES) expect(Math.hypot(r.at[0], r.at[2])).toBeGreaterThan(LIFT.half * 2); });
  it('moves what hangs on its ropes smoothly, and never out of its reach', () => {
    for (const r of ROPES) for (let t = 0, was = heightOf(r, 0); t < 200; t += 0.05) { const y = heightOf(r, t); expect(y).toBeGreaterThanOrEqual(r.low - 1e-6); expect(y).toBeLessThanOrEqual(r.high + 1e-6); expect(Math.abs(y - was)).toBeLessThan(r.pace * 0.05 * 1.3); was = y; }
    for (let t = 0; t < 300; t += 0.5) { expect(landingAt(t)).toBeGreaterThanOrEqual(0); expect(landingAt(t)).toBeLessThanOrEqual(7); }
  });
});
