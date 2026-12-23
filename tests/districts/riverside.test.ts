// The west quay: the river's round, and that what comes and goes with it is ground he can walk on.
import { expect, it } from 'vitest';
import { BAR, STEPS, lies, solids } from '../../src/districts/riverside/bar';
import { Heard } from '../../src/districts/riverside/siren';
import { HIGH, LOW, SHUTS, OPENS, level, warns } from '../../src/districts/riverside/tide';
import { card } from '../../src/districts/riverside/card';
import sheet from '../../src/districts/riverside/chart.json';
import { people } from '../../src/districts/riverside/people';
import { stuff } from '../../src/districts/riverside/ferry';
import { flight } from '../../src/districts/riverside/bridges';
import { caughtBlocks } from '../../src/districts/riverside/catch';
import { tradeBlocks } from '../../src/districts/riverside/trade';
import { blocks } from '../../src/districts/riverside/things';
import { HOUSE, STREET, by } from '../../src/districts/riverside/where';
import { zone } from '../../src/districts/riverside/zone';
import { quietOf } from '../../src/zone/grounds';

it('rises and falls twice a day, never over the quay, and says so before', () => {
  expect(level(3)).toBeCloseTo(LOW); expect(level(9)).toBeCloseTo(HIGH); expect(level(15)).toBeCloseTo(LOW); expect(level(21)).toBeCloseTo(HIGH); expect(HIGH).toBeLessThan(STREET);
  for (const h of OPENS) expect(warns((h + 23.9) % 24)).toBe('up'); for (const h of SHUTS) expect(warns((h + 23.9) % 24)).toBe('down'); expect(warns(3)).toBeNull();
  for (let h = 0; h < 24; h += 0.05) expect(Math.abs(level(h + 0.05) - level(h))).toBeLessThan(0.15);
});
it('the bar is dry at low water and under it at high, and the steps go down to it without a jump', () => {
  for (let z = BAR.from + 6; z < BAR.to - 6; z += 1) for (const out of [2, 4, 6]) { expect(lies(z, out)).toBeGreaterThan(LOW); expect(lies(z, out)).toBeLessThan(HIGH - 0.4); }
  const on = solids(), top = (z: number, out: number): number => { const p = by(z, out); return Math.max(BAR.edge.y - 3, ...on.filter((b) => { const a = 2 * Math.atan2(b.rot!.y, b.rot!.w), x = p.x - b.x, q = p.z - b.z; return Math.abs(x * Math.cos(a) - q * Math.sin(a)) <= b.hx && Math.abs(x * Math.sin(a) + q * Math.cos(a)) <= b.hz; }).map((b) => b.y + b.hy)); };
  for (const { z } of STEPS) { let was = STREET; for (let out = 8.2; out > 2; out -= 0.1) { const y = top(z, out); expect(Math.abs(y - was), `${z}, ${out.toFixed(1)}`).toBeLessThan(0.3); was = y; } }
});
it('the siren calls once for every turn, twice when the water comes, and not at whoever arrives in the middle of it', () => {
  const calls: [number, number][] = [], heard = new Heard(); for (let h = 1; h < 25; h += 0.01) { const n = heard.next(warns(h % 24)); if (n) calls.push([Math.round(h), n]); }
  expect(calls).toEqual([[6, 2], [12, 1], [18, 2], [24, 1]]); const late = new Heard(); expect(late.next('up')).toBe(0); expect(late.next('up')).toBe(0);
});
// (the stop and the one who gives work once stood in it: the picture was black)
it('nobody arrives, stands, walks or lies inside the house on the quay', () => {
  const inside = ({ x, z }: { x: number; z: number }, by = 0.4): boolean => x > HOUSE.x0 - by && x < HOUSE.x1 + by && z > HOUSE.z0 - by && z < HOUSE.z1 + by;
  const at: [string, { x: number; z: number }][] = [...Object.entries(card.spots!).map(([id, m]): [string, { x: number; z: number }] => [id, m.at]), ...people.stands.map((p): [string, { x: number; z: number }] => [p.id, p.at]), ...people.rounds.flatMap((p) => p.along.map((q): [string, { x: number; z: number }] => [p.id, q])), ...people.crowd!.places.flatMap((p, i) => p.along.map((q): [string, { x: number; z: number }] => [`crowd ${i}`, q])), ...[...blocks(), ...stuff()].map((b, i): [string, { x: number; z: number }] => [`thing ${i}`, b])];
  expect(at.filter(([, p]) => inside(p)).map(([id]) => id)).toEqual([]);
});
// (without this the map shows the quay as open and offers no journey: it said so to a player on the public page)
it('whoever has finished the mission that opens the quay can travel there by the map', () => { for (const stop of Object.keys(card.stops!)) expect((sheet.known as Record<string, string>)[stop], stop).toBe(card.after!.mission); });
// (whoever stands on quiet ground is left alone: it reached into both gangs, he stood among them, and no blow fell)
it('no quiet ground lies where he fights a gang: not under its men, nor two metres round them', () => {
  const far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), bad: string[] = [];
  for (const c of zone.camps) for (const { at } of c.bands.flat()) for (const k of c.walks ? [0, 0.5, 1] : [0]) for (const q of quietOf(zone)) { const p = { x: at.x + (c.walks?.by.x ?? 0) * k, z: at.z + (c.walks?.by.z ?? 0) * k }; if (far(p, q.at) < q.r + 2) bad.push(`${c.id}: ${q.name}, ${far(p, q.at).toFixed(1)} m, quiet ${q.r.toFixed(1)}`); }
  expect(bad).toEqual([]);
});
it('nothing stands in the way of whoever walks a round there to be fought, and nobody of the quay\'s people either', () => {
  const solid: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number }[] = [...blocks(), ...stuff(), ...caughtBlocks(), ...tradeBlocks(), ...flight()], bad: string[] = [];
  for (const c of zone.camps.filter((q) => q.walks)) for (const { at } of c.bands.flat()) for (let k = 0; k <= 1; k += 0.04) { const p = { x: at.x + c.walks!.by.x * k, z: at.z + c.walks!.by.z * k };
    for (const b of solid) { const dx = p.x - b.x, dz = p.z - b.z, a = b.yaw ?? 0, u = dx * Math.cos(a) - dz * Math.sin(a), w = dx * Math.sin(a) + dz * Math.cos(a); if (Math.abs(u) < b.hx + 0.4 && Math.abs(w) < b.hz + 0.4 && b.y + b.hy > STREET + 0.3 && b.y - b.hy < STREET + 2) bad.push(`${c.id} at ${p.z.toFixed(1)}: ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`); }
    if (p.x > HOUSE.x0 - 0.4 && p.x < HOUSE.x1 + 0.4 && p.z > HOUSE.z0 - 0.4 && p.z < HOUSE.z1 + 0.4) bad.push(`${c.id} in the house at ${p.z.toFixed(1)}`);
    for (const s of [...people.stands.map((q) => q.at), ...people.rounds.flatMap((r) => r.along)]) if (Math.hypot(s.x - p.x, s.z - p.z) < 1.2) bad.push(`${c.id}: somebody at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`); }
  expect([...new Set(bad)]).toEqual([]);
});
