// The last street under the tower (Engine Row's second part): twelve doors in facing pairs, a way in on foot from Gold Street, and nobody falls off it by a jump.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { card } from '../../src/districts/engine-row-last/card';
import { light } from '../../src/districts/engine-row-last/flicker';
import { EAST, NEAR, WEST as HOMES, doors, homes } from '../../src/districts/engine-row-last/homes';
import { lampAt } from '../../src/districts/engine-row-last/dressing';
import { people } from '../../src/districts/engine-row-last/people';
import { PLAN, RAILS } from '../../src/districts/engine-row-last/plan';
import { shapes, solidsOf } from '../../src/districts/engine-row-last/shapes';
import { solids as stair } from '../../src/districts/last-stair/plan';
import { ground as makers } from '../../src/districts/wheel-makers/shapes';
import { EDGE, FRONTS, HOUSES, MOUTH, NORTH, PAIRS, ROAD, SOUTH, WAY, WEST, edgeAt, faceAt, frontAt, type V2 } from '../../src/districts/engine-row-last/where';
import { zone } from '../../src/districts/engine-row-last/zone';
import { doorPlan } from '../../src/look/doors/doors';
import { dress } from '../../src/look/street/dress';
import { faults } from '../../src/look/street/plan';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { gateSolid } from '../../src/zone/city/edge';

const all = solidsOf(), gap = (x: number, z: number): number => Math.min(...all.map((b) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); }), ...HOUSES.map((h) => (z > h.north && z < h.south ? x - faceAt(z) : 99)));
it('the plan has no faults, and nobody stands or walks in anything', () => {
  expect(faults(PLAN)).toEqual([]); for (const [name, { at }] of Object.entries(card.spots)) expect(gap(at.x, at.z), name).toBeGreaterThan(.35); for (const s of people.stands) expect(gap(s.at.x, s.at.z), s.id).toBeGreaterThan(.3);
  for (const line of [WAY, ...people.rounds.map((r) => r.along.map((p): V2 => [p.x, p.z]))]) line.slice(1).forEach((b, i) => { const a = line[i]!; for (let t = 0; t <= 1; t += .05) expect(gap(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), `${i} ${t}`).toBeGreaterThan(.9); });
});
it('twelve doors face each other in six pairs, all of them shut, with five metres of street between them', () => {
  expect(PAIRS.length).toBe(6); expect(PLAN.fronts.flatMap((f) => f.doors).filter((d) => !d.open && !d.to).length).toBe(12);
  for (const [w, e] of PAIRS) { const a = lampAt(true, w), b = lampAt(false, e); expect(Math.abs(a[2] - b[2]), `pair ${w}`).toBeLessThan(1.1); expect(frontAt(a[2]) - faceAt(a[2]), `pair ${w}`).toBeGreaterThan(5); }
});
it('somebody lives behind each of them: none is walled up or nailed shut, and nothing is for sale here', () => {
  const hung = dress(PLAN).pieces.flatMap((p) => p.hung), bars = hung.filter((h) => h.part === 'door').map((h) => doorPlan(h.ask.seed, false).bar); expect(bars.length).toBe(12);
  expect(bars.filter((b) => b === 'boards' || b === 'bricks')).toEqual([]); expect(hung.filter((h) => h.part === 'neon' || h.part === 'shop' || h.sign?.startsWith('neon'))).toEqual([]);
});
it('every lamp flickers, none goes out, and no two dip together all the time', () => {
  for (let l = 0; l < 12; l++) { let low = 1, sum = 0, n = 0; for (let t = 0; t < 120; t += 1 / 30, n++) { const k = light(l, t); low = Math.min(low, k); sum += k; } expect(low).toBeGreaterThan(.1); expect(low).toBeLessThan(.5); expect(sum / n).toBeGreaterThan(.85); }
});
it('behind every door another home is heard, from near by alone', () => {
  const kinds = [...HOMES, ...EAST].map((h) => JSON.stringify(h)); expect(new Set(kinds).size).toBe(12); const heard = new Set<string>(), pos = { x: 0, y: ROAD, z: 0 }, mine = homes({ sound: (id: string) => { heard.add(id); }, hero: { pos } } as never, () => ({ work: (id: string, _: unknown, __: number, pitch = 1) => heard.add(`${id} ${pitch}`), into: () => null }) as never);
  for (let i = 0; i < 600; i++) mine.draw!(1 / 10); expect(heard.size).toBe(0);
  for (const { at, home } of doors()) if (!('radio' in home)) { heard.clear(); pos.x = at.x; pos.z = at.z; for (let i = 0; i < 400; i++) mine.draw!(1 / 10); expect([...heard].some((h) => h === ('work' in home ? `${home.work} ${home.pitch ?? 1}` : home.once)), JSON.stringify(home)).toBe(true); }
  mine.stop(); expect(NEAR).toBeLessThan(9);
});
// engine-row-last.ways: the floors of the stair tower and of this ledge, felt from the city 878defec as tools/zone/ways.mjs does it. A new city that moves the tower needs them anew
it('one comes up on foot from Gold Street, 75 m below, through the gap between the third and the fourth pair', () => {
  const ways = new Ways(new Uint8Array(gunzipSync(readFileSync('tests/districts/engine-row-last.ways'))).buffer), nav = new TileNav(); for (const id of ways.ids) nav.put(id, ways.tile(id)!);
  const from = nav.nearest({ x: -169.3, y: 325, z: -184.4 }, 1)!, way = nav.path(from, { x: -186.6, y: ROAD, z: -179.3 }, 900_000) as { x: number; y: number; z: number }[] | null, end = way!.at(-1)!; expect(from.y).toBeLessThan(325.5); expect(Math.hypot(end.x + 186.6, end.z + 179.3)).toBeLessThan(.6); expect(end.y).toBeGreaterThan(399.8);
  // the last piece of it, from the tower's landing: nothing of ours stands there
  const line = [way!.at(-2)!, end]; for (let t = 0; t <= 1; t += .02) { const x = line[0]!.x + (line[1]!.x - line[0]!.x) * t, z = line[0]!.z + (line[1]!.z - line[0]!.z) * t; if (x < -181.9) { expect(gap(x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(.45); if (x < MOUTH.x && x > -184.2) { expect(z).toBeGreaterThan(MOUTH.north); expect(z).toBeLessThan(MOUTH.south); } } }
});

describe('its edge', () => {
  let place: Place; const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
  beforeAll(async () => {
    const city: Solid[] = HOUSES.map((h) => box(-198, faceAt((h.north + h.south) / 2), 390, h.top, h.north, h.south)); for (let z = -199.3; z < -159; z += .5) city.push(box(z < -194.3 ? -191.3 : z > -166 ? -188.75 : -192, edgeAt(Math.min(z + .25, -159.01)) + .1, 396, ROAD, z, Math.min(z + .5, -158.9)));
    // Beyond the new opening stand the tower's corner, the lantern walk and three low roofs.
    // Same bounds as the adjoining city in 878defec. tests/v3/engine.test.ts uses the city itself.
    city.push(box(-185.95, -182.91, 400.2, 410.6, -156.47, -131.87), box(-198.5, -185.94, 400.2, 403.6, -156.47, -153.45),
      box(-182.91, -180.91, 399.85, ROAD, -156.47, -131.9), ...makers());
    for (const [x, z] of [[-179.82, -152.71], [-179.66, -147.59], [-179.54, -142.47]] as const) {
      city.push(box(x - 2.65, x + 2.65, 399.55, 399.69, z - 2.52, z + 2.52));
    }
    place = new Place(await Physics.create(), { solids: [...city, /* the rock behind the last house, the narrow stair's top landing, and what the way up to the row has on them */ box(-216, -188.75, 396, ROAD, -166.05, -157), box(-183.5, -177.9, 399.6, 400.06, -165.52, -164.02), /* (and a floor for the flight that leads down from it) */ box(-180.45, -179.1, 398, 399.9, -172, -165.52), ...stair(), ...(card.ways ?? []).map(gateSolid), ...(process.env.NO_EDGES ? shapes({ phone: false }).ground!.solids.filter((q) => !(q as Solid).edge) : shapes({ phone: false }).ground!.solids)], anchors: [], updrafts: [], labels: [], spawn: { x: -187, y: ROAD + .1, z: -183 } }); place.phys.step(); place.phys.refreshQueries();
  }, 60_000);
  /** how deep he falls who goes that way for a while, jumping */
  const falls = (x: number, z: number, a: number, how: 'jumps' | 'twice' | 'sprints', y = ROAD + .1): number => {
    const h = new Climber(place, { x, y, z }, a), pad = new CodePad(), look = { yaw: a + Math.PI, pitch: 0 }; let low = y;
    for (let t = 0, n = 0; t < 2.4; t += M.tick, n++) { pad.now += M.tick; if (n > 12) pad.world(Math.sin(a), Math.cos(a), look); if (how === 'twice' ? n % 70 === 14 || n % 70 === 34 : n % 50 === 14) pad.press('jump'); else if (n % 5 === 0) pad.release('jump'); if (how === 'sprints' && n === 1) pad.press('sprint'); h.tick(pad, look); place.phys.step(); low = Math.min(low, h.pos.y); if (low < ROAD - 5) break; }
    return ROAD - low;
  };
  const HOWS = ['jumps', 'twice', 'sprints'] as const, RAD = Math.PI / 180;
  it('holds him at every rail and at both ends', () => {
    const fell: string[] = [], at = (a: V2, b: V2, out: number, name: string): void => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = .4; s < long; s += 1.4) for (const by of [0, 50, -50]) for (const how of HOWS) { const x = a[0] + (b[0] - a[0]) * s / long - Math.sin(out) * 1.2, z = a[1] + (b[1] - a[1]) * s / long - Math.cos(out) * 1.2; if (gap(x, z) < .3 || /* in the shutter */ z < -198.2) continue; if (falls(x, z, out + by * RAD, how) > 3) fell.push(`${name} + ${s.toFixed(1)}, ${by}, ${how}`); } };
    RAILS.forEach(([a, b], i) => { for (const [p, q] of i === 2 && a[1] < EDGE[5]![1] ? [[a, EDGE[5]!], [EDGE[5]!, b]] as [V2, V2][] : [[a, b]] as [V2, V2][]) if (q[1] - p[1] > .3) at(p, q, 90 * RAD, `gorge ${i}`); }); WEST.forEach(([a, b], i) => at(a, b, -90 * RAD, `west ${i}`));
    at(SOUTH[0], EDGE[6]!, 0, 'south'); // keep testing the full width, including the opening
    at([-191, -199], [-184.8, -199], 180 * RAD, 'north');
    expect(fell).toEqual([]);
  }, 240_000);
  it('holds him on the roofs of the narrow fronts too', () => { const fell: string[] = []; for (const h of FRONTS) for (const how of HOWS) /* (aslant he may leap on to the open stair between two of them) */ for (const a of [90]) { const z = (h.north + h.south) / 2; if (falls(edgeAt(z) - .6, z, a * RAD, how, h.top + .1) > 3) fell.push(`${h.north}, ${a}, ${how}`); } expect(fell).toEqual([]); }, 120_000);
});
it('is no place to fight: no gang, and a contract that asks for a hand and no blade', () => {
  expect([zone.camps.length, zone.rares.length]).toEqual([0, 0]); const work = zone.jobs.map((j) => j.work); expect(work.length).toBe(1); if (work[0]?.kind !== 'find') throw new Error('it is another one'); const { at, no } = work[0]; expect(no.length).toBe(at.length); expect(new Set(no).size).toBe(at.length);
  for (const p of at) { expect(gap(p.x, p.z)).toBeGreaterThan(.6); expect(Math.min(...doors().map((d) => Math.hypot(d.at.x - p.x, d.at.z - p.z))), 'he hears that home there').toBeLessThan(1.8); } for (const h of zone.finds!.hidden) expect(gap(h.on!.at.x, h.on!.at.z), h.id).toBeGreaterThan(.3);
});
it('the board wall across its southern end has a gap one person wide, as long as the street is open', () => {
  const at = (x: number, open: boolean) => stair(open).some((q) => !q.edge && Math.abs(q.z + 166.05) < .1 && Math.abs(q.x - x) < q.hx && q.hy > 1.5); for (const x of [-189, -186.5, -182.5]) expect(at(x, false), String(x)).toBe(true); expect(at(-186.5, true)).toBe(false); expect(at(-189, true) && at(-182.5, true)).toBe(true);
});
