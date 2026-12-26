// The parts that are made out of a list (src/districts/quarter.ts): their ways are free and wide, the ground has no hole, nobody stands in a thing, the rail runs without a gap, and each lies on
// its own district's ground. One more part is one more line in PARTS.
import { describe, expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card as birdCard } from '../../src/districts/bird-market/card';
import { people as birdPeople } from '../../src/districts/bird-market/people';
import * as bird from '../../src/districts/bird-market/plan';
import * as birdShapes from '../../src/districts/bird-market/shapes';
import { zone as birdZone } from '../../src/districts/bird-market/zone';
import { card as bankCard } from '../../src/districts/black-streets-west/card';
import { people as bankPeople } from '../../src/districts/black-streets-west/people';
import * as bank from '../../src/districts/black-streets-west/plan';
import * as bankShapes from '../../src/districts/black-streets-west/shapes';
import { west } from '../../src/districts/black-streets-west/where';
import { zone as bankZone } from '../../src/districts/black-streets-west/zone';
import { card as ropeCard } from '../../src/districts/rope-street/card';
import { people as ropePeople } from '../../src/districts/rope-street/people';
import * as rope from '../../src/districts/rope-street/plan';
import * as ropeShapes from '../../src/districts/rope-street/shapes';
import { zone as ropeZone } from '../../src/districts/rope-street/zone';
import { card as footCard } from '../../src/districts/foundry-stair/card';
import { people as footPeople } from '../../src/districts/foundry-stair/people';
import * as foot from '../../src/districts/foundry-stair/plan';
import * as footShapes from '../../src/districts/foundry-stair/shapes';
import { zone as footZone } from '../../src/districts/foundry-stair/zone';
import { card as archCard } from '../../src/districts/the-arches/card';
import { people as archPeople } from '../../src/districts/the-arches/people';
import * as arch from '../../src/districts/the-arches/plan';
import * as archShapes from '../../src/districts/the-arches/shapes';
import { zone as archZone } from '../../src/districts/the-arches/zone';
import { card as endCard } from '../../src/districts/station-road-end/card';
import { people as endPeople } from '../../src/districts/station-road-end/people';
import * as end from '../../src/districts/station-road-end/plan';
import * as endShapes from '../../src/districts/station-road-end/shapes';
import { zone as endZone } from '../../src/districts/station-road-end/zone';
import { card as walkCard } from '../../src/districts/swallow-walk/card';
import { people as walkPeople } from '../../src/districts/swallow-walk/people';
import * as walk from '../../src/districts/swallow-walk/plan';
import * as walkShapes from '../../src/districts/swallow-walk/shapes';
import { zone as walkZone } from '../../src/districts/swallow-walk/zone';
import { card as yardCard } from '../../src/districts/mask-yard/card';
import { people as yardPeople } from '../../src/districts/mask-yard/people';
import * as yard from '../../src/districts/mask-yard/plan';
import * as yardShapes from '../../src/districts/mask-yard/shapes';
import { zone as yardZone } from '../../src/districts/mask-yard/zone';
import { card as yardsCard } from '../../src/districts/boat-yards/card';
import { people as yardsPeople } from '../../src/districts/boat-yards/people';
import * as yards from '../../src/districts/boat-yards/plan';
import * as yardsShapes from '../../src/districts/boat-yards/shapes';
import { zone as yardsZone } from '../../src/districts/boat-yards/zone';
import { card as washCard } from '../../src/districts/wash-steps/card';
import { people as washPeople } from '../../src/districts/wash-steps/people';
import * as wash from '../../src/districts/wash-steps/plan';
import * as washShapes from '../../src/districts/wash-steps/shapes';
import { zone as washZone } from '../../src/districts/wash-steps/zone';
import { card as cuttersCard } from '../../src/districts/coffin-river/card';
import { people as cuttersPeople } from '../../src/districts/coffin-river/people';
import * as cutters from '../../src/districts/coffin-river/plan';
import * as cuttersShapes from '../../src/districts/coffin-river/shapes';
import { zone as cuttersZone } from '../../src/districts/coffin-river/zone';
import { card as makersCard } from '../../src/districts/coffin-wall/card';
import { people as makersPeople } from '../../src/districts/coffin-wall/people';
import * as makers from '../../src/districts/coffin-wall/plan';
import * as makersShapes from '../../src/districts/coffin-wall/shapes';
import { zone as makersZone } from '../../src/districts/coffin-wall/zone';
import { card as square } from '../../src/districts/dragon-gate/card';
import { card as kiteCard } from '../../src/districts/kite-makers/card';
import { people as kitePeople } from '../../src/districts/kite-makers/people';
import * as kite from '../../src/districts/kite-makers/plan';
import * as kiteShapes from '../../src/districts/kite-makers/shapes';
import { zone as kiteZone } from '../../src/districts/kite-makers/zone';
import { card as kiteRoofs } from '../../src/districts/kite-roofs/card';
import { card as terraceCard } from '../../src/districts/lantern-terrace/card';
import { people as terracePeople } from '../../src/districts/lantern-terrace/people';
import * as terrace from '../../src/districts/lantern-terrace/plan';
import * as terraceShapes from '../../src/districts/lantern-terrace/shapes';
import { zone as terraceZone } from '../../src/districts/lantern-terrace/zone';
import { card as lowCard } from '../../src/districts/low-bridge/card';
import { people as lowPeople } from '../../src/districts/low-bridge/people';
import * as low from '../../src/districts/low-bridge/plan';
import * as lowShapes from '../../src/districts/low-bridge/shapes';
import { ARCADE, by, LANE } from '../../src/districts/low-bridge/where';
import { zone as lowZone } from '../../src/districts/low-bridge/zone';
import { card as damCard } from '../../src/districts/north-dam/card';
import { people as damPeople } from '../../src/districts/north-dam/people';
import * as dam from '../../src/districts/north-dam/plan';
import * as damShapes from '../../src/districts/north-dam/shapes';
import { M as damM } from '../../src/districts/north-dam/where';
import { zone as damZone } from '../../src/districts/north-dam/zone';
import { card as cliffCard } from '../../src/districts/north-road/card';
import { people as cliffPeople } from '../../src/districts/north-road/people';
import * as cliff from '../../src/districts/north-road/plan';
import * as cliffShapes from '../../src/districts/north-road/shapes';
import { M as cliffM } from '../../src/districts/north-road/where';
import { zone as cliffZone } from '../../src/districts/north-road/zone';
import { card as eastCard } from '../../src/districts/north-road-east/card';
import { people as eastPeople } from '../../src/districts/north-road-east/people';
import * as east from '../../src/districts/north-road-east/plan';
import * as eastShapes from '../../src/districts/north-road-east/shapes';
import { M as eastM } from '../../src/districts/north-road-east/where';
import { zone as eastZone } from '../../src/districts/north-road-east/zone';
import { card as laneCard } from '../../src/districts/radio-lane/card';
import { people as lanePeople } from '../../src/districts/radio-lane/people';
import * as lane from '../../src/districts/radio-lane/plan';
import * as laneShapes from '../../src/districts/radio-lane/shapes';
import { zone as laneZone } from '../../src/districts/radio-lane/zone';
import { card as ringCard } from '../../src/districts/round-hall/card';
import { people as ringPeople } from '../../src/districts/round-hall/people';
import * as ring from '../../src/districts/round-hall/plan';
import * as ringShapes from '../../src/districts/round-hall/shapes';
import { on } from '../../src/districts/round-hall/where';
import { zone as ringZone } from '../../src/districts/round-hall/zone';
import { card as stalls } from '../../src/districts/shutter-street/card';
import { groundOf } from '../../src/zone/city/territory';

type XZ = readonly [number, number];
/** a line along the north road, so far beside its middle */
const beside = (m: typeof damM, from: number, to: number, across: number): XZ[] => { const n = Math.ceil((to - from) / 6); return Array.from({ length: n + 1 }, (_, i) => { const { at } = m.on(from + (to - from) * i / n, across); return [at[0], at[2]] as const; }); };
/** `ways`: lines from corner to corner that he walks without a stop, and how wide they are at the least */
const PARTS = [
  { card: terraceCard, people: terracePeople, zone: terraceZone, q: terrace.QUARTER, made: terraceShapes, ways: [{ wide: 4.9, along: [[-37.2, 171], [-38.6, 186], [-38.6, 245]] }, { wide: 4.9, along: [[-19.85, 171], [-19.85, 246]] }, { wide: 5.5, along: [[-15, 165.4], [-6, 165.4]] }, { wide: 1.8, along: [[-38, 248.1], [-6, 248.1]] }, { wide: 5, along: [[-33, 242], [-25, 242]] }, { wide: 3, along: [[-33.6, 156], [-35, 160]] }, { wide: 5, along: [[-34, 163.6], [-16, 163.6]] }] as { wide: number; along: XZ[] }[] },
  { card: laneCard, people: lanePeople, zone: laneZone, q: lane.QUARTER, made: laneShapes, ways: [{ wide: 4.9, along: [[38.2, 171], [39.2, 186], [39.2, 245]] }, { wide: 4.9, along: [[21.85, 171], [21.85, 246]] }, { wide: 5.5, along: [[8, 165.4], [17, 165.4]] }, { wide: 1.8, along: [[40, 248.1], [8, 248.1]] }, { wide: 2.2, along: [[35.9, 157], [36.6, 163], [21.85, 165.9], [21.85, 171]] }, { wide: 5, along: [[27, 204], [35, 204]] }] as { wide: number; along: XZ[] }[] },
  { card: ropeCard, people: ropePeople, zone: ropeZone, q: rope.QUARTER, made: ropeShapes, ways: [{ wide: 4, along: [[-198.4, 182.4], [-198.4, 191]] }, { wide: 4, along: [[-203, 193.6], [-203.2, 205], [-203.4, 219]] }, { wide: 5, along: [[-206, 223], [-206.6, 240]] }, { wide: 1.9, along: [[-213, 196], [-213.2, 220]] }] as { wide: number; along: XZ[] }[] },
  { card: footCard, people: footPeople, zone: footZone, q: foot.QUARTER, made: footShapes, ways: [{ wide: 3, along: [[-187, 184], [-187, 194]] }, { wide: 2.6, along: [[-186.8, 194], [-186.6, 210]] }, { wide: 5, along: [[-185, 214.6], [-174, 214.8]] }, { wide: 3, along: [[-174, 216], [-169.4, 221.4]] }] },
  { card: archCard, people: archPeople, zone: archZone, q: arch.QUARTER, made: archShapes, ways: [{ wide: 4, along: [[-194.4, 182], [-194.6, 191]] }, { wide: 2.4, along: [[-196.6, 192], [-198, 197.6]] }, { wide: 4, along: [[-199.6, 198.6], [-200, 212]] }, { wide: 5, along: [[-197.4, 211], [-196.6, 218]] }] as { wide: number; along: XZ[] }[] },
  { card: yardsCard, people: yardsPeople, zone: yardsZone, q: yards.QUARTER, made: yardsShapes, ways: [{ wide: 4.4, along: [[-58, -129.6], [-57.9, -142]] }, { wide: 3.6, along: [[-57.9, -142], [-61.4, -147.2]] }, { wide: 3.6, along: [[-70.2, -150.4], [-69.6, -156.4], [-72.4, -168], [-70.6, -178], [-70.6, -194], [-69, -200]] }, { wide: 1.6, along: [[-56.4, -167], [-56.4, -186]] }, { wide: 5, along: [[-72, -204], [-65, -204]] }] as { wide: number; along: XZ[] }[] },
  { card: washCard, people: washPeople, zone: washZone, q: wash.QUARTER, made: washShapes, ways: [{ wide: 3, along: [[-34.6, -118], [-35, -134], [-35.4, -146], [-35.4, -156], [-35.4, -164], [-35, -172], [-34.4, -182], [-34.4, -190]] }, { wide: 3, along: [[-34.4, -190], [-34.4, -198]] }] as { wide: number; along: XZ[] }[] },
  { card: kiteCard, people: kitePeople, zone: kiteZone, q: kite.QUARTER, made: kiteShapes, ways: [{ wide: 5, along: [[170.8, -179], [170.9, -194], [171.2, -203], [173, -212], [176.8, -221.5]] }, { wide: 2.4, along: [[178.6, -196.6], [179, -204], [180.4, -213]] }, { wide: 2.4, along: [[195.7, -180], [195.6, -185.8]] }, { wide: 3.4, along: [[193.4, -187], [193.5, -195.4]] }, { wide: 4, along: [[194.4, -205.6], [195.6, -218], [196.4, -226]] }, { wide: 5.5, along: [[180, -227.6], [186, -233.6], [198, -233.6]] }] as { wide: number; along: XZ[] }[] },
  { card: cuttersCard, people: cuttersPeople, zone: cuttersZone, q: cutters.QUARTER, made: cuttersShapes, ways: [{ wide: 3.4, along: [[-84.2, -79.4], [-82.3, -94], [-81.7, -106], [-81.5, -120]] }, { wide: 2.6, along: [[-81.5, -125.6], [-77.8, -127.6], [-70.7, -127.8]] }, { wide: 2.4, along: [[-70.7, -129], [-70.7, -132.4]] }, { wide: 2.4, along: [[-74.4, -133.4], [-81.5, -134.6]] }, { wide: 3.4, along: [[-81.3, -138], [-81.3, -149], [-81.3, -163]] }, { wide: 4, along: [[-81, -149.7], [-74, -149.7]] }] },
  { card: makersCard, people: makersPeople, zone: makersZone, q: makers.QUARTER, made: makersShapes, ways: [{ wide: 3.6, along: [[-90.9, -87.6], [-88.9, -100], [-88.3, -112], [-88, -120], [-88, -150], [-87, -154], [-87, -158.4], [-88.6, -164], [-88.6, -168.6]] }, { wide: 3.6, along: [[-91.5, -159.1], [-96, -159.1]] }, { wide: 4, along: [[-89.4, -171.6], [-80, -172.4]] }] },
  { card: endCard, people: endPeople, zone: endZone, q: end.QUARTER, made: endShapes, ways: [{ wide: 3.4, along: [[216.4, 139.4], [217.2, 146], [217.8, 152]] }, { wide: 4, along: [[218, 156], [219.2, 166], [219.8, 176]] }, { wide: 1.4, along: [[213, 174.6], [217, 174.6]] }] as { wide: number; along: XZ[] }[] },
  { card: walkCard, people: walkPeople, zone: walkZone, q: walk.QUARTER, made: walkShapes, ways: [{ wide: 3, along: [[194.4, 169], [196.6, 164], [196.6, 156], [195, 149.6], [192.8, 145.6]] }, { wide: 2.8, along: [[191.2, 123], [190.4, 116], [187.6, 109], [184.6, 102.4], [181.6, 96], [181.2, 89], [182, 83], [183.6, 78], [183.6, 74]] }] as { wide: number; along: XZ[] }[] },
  { card: yardCard, people: yardPeople, zone: yardZone, q: yard.QUARTER, made: yardShapes, ways: [{ wide: 2.4, along: [[135.7, -9.6], [135.2, -4], [134.8, 2]] }, { wide: 1.9, along: [[134.8, 1.6], [135.5, 4.6], [135.2, 7.8], [133.2, 11.4]] }, { wide: 2.4, along: [[132.4, 14], [132.8, 19]] }] as { wide: number; along: XZ[] }[] },
  { card: birdCard, people: birdPeople, zone: birdZone, q: bird.QUARTER, made: birdShapes, ways: [{ wide: 4.4, along: [[192.6, 184], [193, 191]] }, { wide: 4.4, along: [[193, 191], [193, 205]] }, { wide: 3, along: [[192, 207], [192, 217]] }, { wide: 5, along: [[193.6, 221.5], [193.8, 235]] }, { wide: 2.5, along: [[200, 191], [200, 198]] }, { wide: 2.6, along: [[199.8, 204], [200.6, 219], [200.8, 235]] }] as { wide: number; along: XZ[] }[] },
  { card: bankCard, people: bankPeople, zone: bankZone, q: bank.QUARTER, made: bankShapes, ways: [{ wide: 2.7, along: [west(5, 3, 3), west(6, 1, 3), west(6, 5, 3), west(7, 3, 3), west(8, 3, 3), west(9, 3, 3)] }, { wide: 1.8, along: [west(10, 5.4, .3), west(11, 1, .1), west(11, 5, 0), west(12, 2, 0)] }, { wide: 2.1, along: [west(12, 6.6, .8), west(13, 3, .9), west(13, 8, .9), west(14, 4, 3)] }, { wide: 2, along: [[-66, 119.5], [-57.2, 119.5]] }] },
  { card: lowCard, people: lowPeople, zone: lowZone, q: low.QUARTER, made: lowShapes, ways: [{ wide: 2.4, along: [by(ARCADE, -.8, 2.6), by(ARCADE, -.8, 17)] }, { wide: 2.6, along: [by(ARCADE, -.8, 17), [-113.6, -7.4], [-95, -.8]] }, { wide: 4, along: [[-95, -.8], [-50, -.8]] }, { wide: 1.9, along: LANE }] },
  { card: cliffCard, people: cliffPeople, zone: cliffZone, q: cliff.QUARTER, made: cliffShapes, road: true, ways: [{ wide: 4.4, along: beside(cliffM, .5, cliffM.LONG - .5, 0) }] },
  { card: damCard, people: damPeople, zone: damZone, q: dam.QUARTER, made: damShapes, road: true, ways: [{ wide: 4.4, along: beside(damM, 6, 99, 1) }, { wide: 2.6, along: beside(damM, 99, 121, 3) }, { wide: 4.4, along: beside(damM, 121, damM.LONG - 6, 1) }] },
  { card: eastCard, people: eastPeople, zone: eastZone, q: east.QUARTER, made: eastShapes, road: true, ways: [{ wide: 4.4, along: beside(eastM, .5, eastM.LONG - .5, 0) }] },
  { card: ringCard, people: ringPeople, zone: ringZone, q: ring.QUARTER, made: ringShapes, ways: [{ wide: 5, along: Array.from({ length: 33 }, (_, i) => on(-180 + i * 11.25, 23.8)) }, { wide: 3, along: [on(0, 23), on(0, 16)] }, { wide: 3, along: [on(-135, 23), on(-135, 10)] }] },
];
const yawOf = (b: Solid): number => (b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0);
const within = (b: Solid, x: number, z: number, more = 0): boolean => { const yaw = yawOf(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
/** places every `step` m along such a line, and the way it runs there */
const places = (along: readonly XZ[], step: number): [x: number, z: number, dx: number, dz: number][] => along.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = along[i]!, long = Math.hypot(bx - ax, bz - az), n = Math.ceil(long / step); return Array.from({ length: n + 1 }, (_, k): [number, number, number, number] => [ax + (bx - ax) * k / n, az + (bz - az) * k / n, (bx - ax) / long, (bz - az) / long]); });

describe.each(PARTS)('$card.id', ({ card, people, zone, q, made, ways, ...more }) => {
  const THINGS = made.stood().filter((b) => b.tone !== 'floor' && b.y - b.hy < q.y + 2.4) /* (not a stage he can stand on, nor the rail of a ledge over his head) */, FLOOR = made.ground().filter((s) => s.tone === 'floor'), Y = q.y;
  const thing = (x: number, z: number, more: number): Solid | undefined => THINGS.find((b) => within(b, x, z, more)), paved = (x: number, z: number): boolean => FLOOR.some((b) => within(b, x, z));
  test('its ways are paved without a hole, and as wide as they should be', () => {
    for (const { wide, along } of ways as { wide: number; along: XZ[] }[]) for (const [x, z, dx, dz] of places(along, .5)) {
      expect(paved(x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); let free = 0; for (const s of [-1, 1]) { let k = 0; while (k < 5 && paved(x - dz * s * k, z + dx * s * k) && !thing(x - dz * s * k, z + dx * s * k, 0)) k += .1; free += k; }
      expect(free, `${free.toFixed(1)} m wide at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(wide);
    }
  });
  test('the rail stands all along the drop, and no unseen edge anywhere else', () => {
    const all = made.edge.solids(); for (const [ax, az, bx, bz] of q.rails) for (const [x, z, dx, dz] of places([[ax, az], [bx, bz]], .2).slice(1, -1)) expect(all.some((b) => b.tone === 'wall' && !b.edge && within(b, x + dz * .12, z - dx * .12, .14)), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
    expect(THINGS.some((b) => b.edge)).toBe(false);
  });
  test('nobody stands or walks in a thing, and all of them on the paving', () => {
    for (const { id, at: p, role } of people.stands.filter((s) => s.at.y < Y + 1) /* (not who is on a bridge or a crane) */) { expect(paved(p.x, p.z), id).toBe(true); if (role !== 'sitter') expect(thing(p.x, p.z, .2), id).toBeUndefined(); }
    for (const { id, along } of people.rounds) for (const [x, z] of places(along.map((p) => [p.x, p.z] as const), .2)) { expect(paved(x, z), `${id} ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect(thing(x, z, .25), `${id} ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeUndefined(); }
  });
  test('its gang stands free, and nobody of the street in its midst', () => {
    if (!zone.camps.length && 'road' in more) return; const { box, bands } = zone.camps[0]!; for (const { at: p } of bands.flat()) { expect(paved(p.x, p.z)).toBe(true); expect(thing(p.x, p.z, .4)).toBeUndefined(); expect(p.x > box.min.x && p.x < box.max.x && p.z > box.min.z && p.z < box.max.z).toBe(true); }
    for (const { id, at: p } of people.stands) expect(p.x < box.min.x || p.x > box.max.x || p.z < box.min.z - 3 || p.z > box.max.z + 3, id).toBe(true);
  });
  test('his places are free, on the paving and on the district\'s own ground', () => { for (const [name, { at: p }] of Object.entries(card.spots).filter(([, m]) => m.at.y < Y + 1)) { if (!name.endsWith('-keeper')) { expect(paved(p.x, p.z), name).toBe(true); expect(thing(p.x, p.z, .25), name).toBeUndefined(); } expect([card.partOf, /* (a way from one district into the next lies on the ground of both) */ ...(card.id === 'low-bridge' ? ['the-well'] : [])], name).toContain(groundOf(p)); expect(p.y - Y).toBeCloseTo(.05); } });
  test('there is a reason to go there', () => { if ('road' in more) return; /* (the north road's three pieces together, below) */ const { finds, camps, jobs, keepers } = zone; expect(camps.length).toBeGreaterThan(0); expect(jobs.length).toBeGreaterThan(2); expect(finds!.views.length).toBeGreaterThan(1); expect(finds!.hidden.length).toBeGreaterThan(2); expect(keepers!.length).toBeGreaterThan(0); });
  test('what it draws', () => { const { look, lamps } = made.shapes({ phone: false }); let n = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; console.log(card.id, n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeLessThan(430_000); expect(lamps.length).toBeLessThan(180); });
});
test('there is a reason to go over the north road', () => { const all = [cliffZone, damZone, eastZone]; expect(all.flatMap((z) => z.camps)).toHaveLength(1); expect(all.flatMap((z) => z.jobs).length).toBeGreaterThan(5); expect(all.flatMap((z) => z.finds!.views).length).toBeGreaterThan(2); expect(all.flatMap((z) => z.finds!.hidden).length).toBeGreaterThan(5); });
test('the square and the street between them know the same ways', () => {
  for (const { card } of PARTS.filter((p) => p.card.partOf === square.id)) { const here = card.ways!.find((w) => w.to === square.id)!, there = square.ways!.find((w) => w.to === card.id)!; expect(Math.hypot(there.at.x - here.at.x, there.at.z - here.at.z), card.id).toBeLessThan(1); /* (the hoist goes up to the terrace as well, and is none of the street's) */ expect(stalls.joins!.filter((j) => j.to === card.id)).toHaveLength(card.joins!.filter((j) => j.to === stalls.id).length); }
});
test('the Kite Roofs\' first street and the makers\' know the same way', () => { const here = kiteCard.ways![0]!, there = kiteRoofs.ways!.find((w) => w.to === kiteCard.id)!; expect(here.to).toBe(kiteRoofs.id); expect(Math.hypot(there.at.x - here.at.x, there.at.z - here.at.z)).toBeLessThan(1); });
test('along the swallow walk no pot leaves a pocket at the rail in which he who walks straight on stays', () => {
  const near: string[] = [];
  for (const [part, x, z, turn] of walk.QUARTER.goods) { if (part !== 'pot') continue;
    for (const [ax, az, bx, bz] of walk.QUARTER.rails) { const dx = bx - ax, dz = bz - az, long = Math.hypot(dx, dz), k = ((x - ax) * dx + (z - az) * dz) / long / long, off = Math.abs((x - ax) * dz - (z - az) * dx) / long; if (/* (only the rails along the way: in the corner beside the steps nobody walks on) */ long < 2 || Math.abs(dx) > Math.abs(dz) || k < 0 || k > 1 || off > .9) continue;
      // (right against it, and a corner to the way: at a flat side he stays as well)
      const skew = ((turn * Math.PI / 180 - Math.atan2(-dz, dx)) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2) * 180 / Math.PI; if (off > .22 || Math.abs(skew - 45) > 5) near.push(`${x} ${z}: ${off.toFixed(2)} m off the rail, turned ${skew.toFixed(0)}`); }
  }
  expect(near).toEqual([]);
});
