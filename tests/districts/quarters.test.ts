// The parts that are made out of a list (src/districts/quarter.ts): their ways are free and wide, the ground has no hole, nobody stands in a thing, the rail runs without a gap, and each lies on
// its own district's ground. One more part is one more line in PARTS.
import { describe, expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card as yardsCard } from '../../src/districts/boat-yards/card';
import { people as yardsPeople } from '../../src/districts/boat-yards/people';
import * as yards from '../../src/districts/boat-yards/plan';
import * as yardsShapes from '../../src/districts/boat-yards/shapes';
import { zone as yardsZone } from '../../src/districts/boat-yards/zone';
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
import { card as laneCard } from '../../src/districts/radio-lane/card';
import { people as lanePeople } from '../../src/districts/radio-lane/people';
import * as lane from '../../src/districts/radio-lane/plan';
import * as laneShapes from '../../src/districts/radio-lane/shapes';
import { zone as laneZone } from '../../src/districts/radio-lane/zone';
import { card as stalls } from '../../src/districts/shutter-street/card';
import { groundOf } from '../../src/zone/city/territory';

type XZ = readonly [number, number];
/** `ways`: lines from corner to corner that he walks without a stop, and how wide they are at the least */
const PARTS = [
  { card: terraceCard, people: terracePeople, zone: terraceZone, q: terrace.QUARTER, made: terraceShapes, ways: [{ wide: 4.9, along: [[-37.2, 171], [-38.6, 186], [-38.6, 245]] }, { wide: 4.9, along: [[-19.85, 171], [-19.85, 246]] }, { wide: 5.5, along: [[-15, 165.4], [-6, 165.4]] }, { wide: 1.8, along: [[-38, 248.1], [-6, 248.1]] }, { wide: 5, along: [[-33, 242], [-25, 242]] }, { wide: 3, along: [[-33.6, 156], [-35, 160]] }, { wide: 5, along: [[-34, 163.6], [-16, 163.6]] }] as { wide: number; along: XZ[] }[] },
  { card: laneCard, people: lanePeople, zone: laneZone, q: lane.QUARTER, made: laneShapes, ways: [{ wide: 4.9, along: [[38.2, 171], [39.2, 186], [39.2, 245]] }, { wide: 4.9, along: [[21.85, 171], [21.85, 246]] }, { wide: 5.5, along: [[8, 165.4], [17, 165.4]] }, { wide: 1.8, along: [[40, 248.1], [8, 248.1]] }, { wide: 2.2, along: [[35.9, 157], [36.6, 163], [21.85, 165.9], [21.85, 171]] }, { wide: 5, along: [[27, 204], [35, 204]] }] as { wide: number; along: XZ[] }[] },
  { card: yardsCard, people: yardsPeople, zone: yardsZone, q: yards.QUARTER, made: yardsShapes, ways: [{ wide: 4.4, along: [[-58, -129.6], [-57.9, -142]] }, { wide: 3.6, along: [[-57.9, -142], [-61.4, -147.2]] }, { wide: 3.6, along: [[-70.2, -150.4], [-69.6, -156.4], [-72.4, -168], [-70.6, -178], [-70.6, -194], [-69, -200]] }, { wide: 1.6, along: [[-56.4, -167], [-56.4, -186]] }, { wide: 5, along: [[-72, -204], [-65, -204]] }] as { wide: number; along: XZ[] }[] },
  { card: kiteCard, people: kitePeople, zone: kiteZone, q: kite.QUARTER, made: kiteShapes, ways: [{ wide: 5, along: [[170.8, -179], [170.9, -194], [171.2, -203], [173, -212], [176.8, -221.5]] }, { wide: 2.4, along: [[178.6, -196.6], [179, -204], [180.4, -213]] }, { wide: 2.4, along: [[195.7, -180], [195.6, -185.8]] }, { wide: 3.4, along: [[193.4, -187], [193.5, -195.4]] }, { wide: 4, along: [[194.4, -205.6], [195.6, -218], [196.4, -226]] }, { wide: 5.5, along: [[180, -227.6], [186, -233.6], [198, -233.6]] }] as { wide: number; along: XZ[] }[] },
];
const yawOf = (b: Solid): number => (b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0);
const within = (b: Solid, x: number, z: number, more = 0): boolean => { const yaw = yawOf(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
/** places every `step` m along such a line, and the way it runs there */
const places = (along: readonly XZ[], step: number): [x: number, z: number, dx: number, dz: number][] => along.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = along[i]!, long = Math.hypot(bx - ax, bz - az), n = Math.ceil(long / step); return Array.from({ length: n + 1 }, (_, k): [number, number, number, number] => [ax + (bx - ax) * k / n, az + (bz - az) * k / n, (bx - ax) / long, (bz - az) / long]); });

describe.each(PARTS)('$card.id', ({ card, people, zone, q, made, ways }) => {
  const THINGS = made.stood(), FLOOR = made.ground().filter((s) => s.tone === 'floor'), Y = q.y;
  const thing = (x: number, z: number, more: number): Solid | undefined => THINGS.find((b) => within(b, x, z, more)), paved = (x: number, z: number): boolean => FLOOR.some((b) => within(b, x, z));
  test('its ways are paved without a hole, and as wide as they should be', () => {
    for (const { wide, along } of ways) for (const [x, z, dx, dz] of places(along, .5)) {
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
    const { box, bands } = zone.camps[0]!; for (const { at: p } of bands.flat()) { expect(paved(p.x, p.z)).toBe(true); expect(thing(p.x, p.z, .4)).toBeUndefined(); expect(p.x > box.min.x && p.x < box.max.x && p.z > box.min.z && p.z < box.max.z).toBe(true); }
    for (const { id, at: p } of people.stands) expect(p.x < box.min.x || p.x > box.max.x || p.z < box.min.z - 3 || p.z > box.max.z + 3, id).toBe(true);
  });
  test('his places are free, on the paving and on the district\'s own ground', () => { for (const [name, { at: p }] of Object.entries(card.spots).filter(([, m]) => m.at.y < Y + 1)) { if (!name.endsWith('-keeper')) { expect(paved(p.x, p.z), name).toBe(true); expect(thing(p.x, p.z, .25), name).toBeUndefined(); } expect(groundOf(p), name).toBe(card.partOf); expect(p.y - Y).toBeCloseTo(.05); } });
  test('there is a reason to go there', () => { const { finds, camps, jobs, keepers } = zone; expect(camps.length).toBeGreaterThan(0); expect(jobs.length).toBeGreaterThan(2); expect(finds!.views.length).toBeGreaterThan(1); expect(finds!.hidden.length).toBeGreaterThan(2); expect(keepers!.length).toBeGreaterThan(0); });
  test('what it draws', () => { const { look, lamps } = made.shapes({ phone: false }); let n = 0; for (const s of [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods, look.wet]) n += s?.triangles ?? 0; console.log(card.id, n, 'triangles,', lamps.length, 'lamps'); expect(n).toBeLessThan(430_000); expect(lamps.length).toBeLessThan(180); });
});
test('the square and the street between them know the same ways', () => {
  for (const { card } of PARTS.filter((p) => p.card.partOf === square.id)) { const here = card.ways!.find((w) => w.to === square.id)!, there = square.ways!.find((w) => w.to === card.id)!; expect(Math.hypot(there.at.x - here.at.x, there.at.z - here.at.z), card.id).toBeLessThan(1); expect(stalls.joins!.filter((j) => j.to === card.id)).toHaveLength(card.joins!.length); }
});
test('the Kite Roofs\' first street and the makers\' know the same way', () => { const here = kiteCard.ways![0]!, there = kiteRoofs.ways!.find((w) => w.to === kiteCard.id)!; expect(here.to).toBe(kiteRoofs.id); expect(Math.hypot(there.at.x - here.at.x, there.at.z - here.at.z)).toBeLessThan(1); });
