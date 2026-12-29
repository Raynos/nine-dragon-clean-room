// A shop's name persists when furniture changes or its row moves. Street
// geometry, district bounds, activity positions and path tests are all in
// one local frame. No picture or mesh constructor is needed by these cards.
import type { Vec } from '../../../core/hook';
import type { V3 } from '../../../look/parts/shape';
import type { Mark } from '../../../../pages/one/types';
import type { Box, Card } from '../../city/district';
import type { KindId } from '../open/kinds';
import type { StreetBlock } from './block';
import { endOf, heightOf, sitesFor, STOREY, type Gallery, type Port } from './gallery';
import { place, type StreetSite } from './plan';
import type { Crossway } from './span';
import { workAt } from './work';

export interface Bridge {
  from: Gallery;
  span: Crossway;
  /** May lead to a second wing instead of a street. */
  target?: string;
  road: Vec;
  arrival: Vec;
  turn: number;
}
export interface Bay extends Gallery { ports: Port[] }

export function on(plan: Gallery, x: number, y: number, z: number): Vec {
  const [a, b, c] = place(plan.at, plan.turn, [x, y, z]);
  return { x: a, y: b, z: c };
}

/** Build a bridge to a straight edge in front of the doors. At the far
 * end the old street may be on an angle. Its new gap and both sides of
 * the bridge meet at the surveyed points. */
export function cross(plan: Bay, level: 0 | 1, centre: number, width: number,
  edge: number | readonly [number, number], target: string, pavement = 1.25): Bridge {
  const ends = [-1, 1].map((side, i) => ({ x: centre + side * width / 2, z: typeof edge === 'number' ? edge : edge[i]! }));
  const z = (ends[0]!.z + ends[1]!.z) / 2;
  const span: Crossway = { start: plan.walk, ends, bottom: 0, rise: level * STOREY, run: level * 6.2, steps: level * 20 };
  if (Math.min(...ends.map(e => e.z)) < span.start + span.run + .21) throw new Error('No landing on ' + plan.area);
  plan.ports.push({ side: 'front', level, centre, width });
  return { from: plan, span, target, road: on(plan, centre, .05, z + pavement),
    arrival: on(plan, centre, span.rise + .05, plan.walk / 2), turn: plan.turn };
}

/** Matching ports on two opposite service balconies. The deck has a
 * single span and its ends own no extra rail across the route. */
export function link(a: Bay, b: Bay, z: number, level: number, width: number): Bridge {
  if (a.turn !== -90 || b.turn !== 90 || a.at[1] !== b.at[1]) throw new Error('Incompatible courts');
  const centre = z - a.at[2], bottom = STOREY * level, start = a.depth + a.walk, outer = b.depth + b.walk;
  const end = b.at[0] - a.at[0] - outer;
  if (end - start < 1.8) throw new Error('No light well between the two courts');
  a.ports.push({ side: 'rear', level, centre, width });
  b.ports.push({ side: 'rear', level, centre: b.at[2] - z, width });
  const ends = [-1, 1].map(k => ({ x: -centre + k * width / 2, z: end }));
  return { from: a, turn: a.turn + 180, span: { start, ends, bottom, rise: 0, run: 0, steps: 0, lap: 0 },
    arrival: on(a, centre, bottom + .05, -start + 1.14), road: on(a, centre, bottom + .05, -end - 1.14) };
}

/** Select a permanent street name per room. A sibling card may furnish
 * some floors in an existing building, as on Engine Row. */
export function named(wing: Gallery, rows: readonly string[]): StreetSite[] {
  const labels = rows.flatMap(row => row.split(' ')), built = sitesFor(wing);
  if (labels.length !== built.length || new Set(labels).size !== labels.length || labels.some(id => !/^[a-z][a-z-]+$/.test(id)))
    throw new Error('Check the names on ' + wing.wing);
  return built.map((q, i) => ({ ...q, id: wing.area + '-' + labels[i] }));
}

export function court(wings: Bay[], bridges: Bridge[], rooms: StreetSite[], number: number,
  name: string, levels: [number, number], shops: Record<string, KindId>): StreetBlock {
  const { area: id, owner } = wings[0]!;
  if (!rooms.length || new Set(rooms.map(q => q.id)).size !== rooms.length || rooms.some(q => q.area !== id))
    throw new Error('Check the rooms in ' + id);
  const trades: Record<string, KindId> = {};
  for (const [key, trade] of Object.entries(shops)) trades[id + '-' + key] = trade;
  const work = rooms.map(workAt);
  const spots: Record<string, Mark> = {};
  for (const w of work) {
    if ((w.purpose === 'trade') !== !!trades[w.id]) throw new Error('Missing or surplus trade at ' + w.id);
    spots[w.id.slice(id.length + 1)] = { at: w.at, facing: w.facing };
  }
  // Close each rectangle before moving on to the next. The return along
  // the same seam counts twice in the odd/even floor test. Only the runs
  // of pavement are part of this district, with no claim in the gap.
  const walk: Box[] = [], floor: [number, number][] = [];
  const rectangle = (a: Vec, b: Vec, high: number, below: number) => {
    const x = Math.min(a.x, b.x), z = Math.min(a.z, b.z), X = Math.max(a.x, b.x), Z = Math.max(a.z, b.z);
    walk.push({ min: { x: x - .16, y: a.y - below, z: z - .16 }, max: { x: X + .16, y: a.y + high, z: Z + .16 } });
    const first = floor[0] ?? [x, z] as [number, number];
    floor.push([x, z], [X, z], [X, Z], [x, Z], [x, z], first);
  };
  for (const g of wings) {
    if (Math.abs(g.turn) !== 90) throw new Error('An angled court needs its own floor');
    const wide = endOf(g);
    rectangle(on(g, -wide, 0, -g.depth - g.walk), on(g, wide, 0, g.walk), heightOf(g) + 1.66, 1.92);
  }
  const joins: NonNullable<Card['joins']>[number][] = [];
  for (const [i, { from, span, target, turn, road, arrival }] of bridges.entries()) {
    const a = span.ends[0]!, b = span.ends[1]!, start = span.start, end = (a.z + b.z) / 2;
    const leg = { ...from, turn };
    rectangle(on(leg, a.x, span.bottom, start), on(leg, b.x, span.bottom, end), span.rise + 3.51, .42);
    if (target) {
      joins.push({ at: road, to: target });
      spots['landing ' + i] = { at: arrival, facing: (turn + 180) * Math.PI / 180 };
    }
  }
  if (joins.length < 2) throw new Error('No independent second exit at ' + id);
  const low = (k: keyof Vec) => Math.min(...walk.map(b => b.min[k]));
  const high = (k: keyof Vec) => Math.max(...walk.map(b => b.max[k]));
  const card: Card = { id, partOf: owner, name, number, open: true, stops: {}, spots, floor, walk, joins, pavementOnly: true,
    box: { min: { x: low('x') - 1, y: low('y'), z: low('z') - 1 }, max: { x: high('x') + 1, y: high('y'), z: high('z') + 1 } } };
  return { card, work, levels, rooms, trades };
}
