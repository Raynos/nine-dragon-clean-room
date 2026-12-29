// A room is entered from another district's pavement. Its block can load
// as a unit, but the front of each one is measured on its own street level.
// These are data only. Opening a map must never draw the furniture.
import type { V3 } from '../../../look/parts/shape';
import type { Box, Card, Interior } from '../../city/district';
import type { KindId } from '../open/kinds';
import { WALL, atSite, depthOf, streetSites, type Purpose, type StreetSite } from './plan';
import { workAt } from './work';

type Use = Exclude<Purpose, 'trade'> | KindId;
type Method = Exclude<StreetSite['construction'], 'gallery'>;
export type Lot = readonly [
  door: string, use: Use, wall: Method, approachedFrom: string,
  sill: readonly [x: number, y: number, z: number, degrees: number], clearWidth: number, clearDepth: number,
  service?: readonly [side: number, inward: number],
];
export interface StreetBlock {
  card: Card;
  levels: [number, number];
  rooms: StreetSite[];
  work: ReturnType<typeof workAt>[];
  trades: Readonly<Record<string, KindId>>;
}

function inside(q: StreetSite): Interior {
  const depth = depthOf(q) - (q.rear ? 0 : WALL), angle = q.turn * Math.PI / 180;
  return { centre: atSite(q, 0, -.064, -depth / 2), half: q.wide / 2, deep: depth / 2, high: q.high + .064,
    cos: Math.cos(angle), sin: Math.sin(angle), apron: q.hole.wide / 2, through: q.rear };
}
function surround(points: readonly V3[], below: number, above: number): Box {
  const low = (k: number) => Math.min(...points.map(p => p[k]));
  const high = (k: number) => Math.max(...points.map(p => p[k]));
  return { min: { x: low(0), y: low(1) - below, z: low(2) }, max: { x: high(0), y: high(1) + above, z: high(2) } };
}
function walk(q: StreetSite): Box {
  const w = q.wide / 2 + WALL + .18, rear = depthOf(q) + (q.rear ? 1.68 : .32);
  return surround([-w, w].flatMap(x => [-rear, 1.68].map(z => atSite(q, x, 0, z))), .25, q.high + .53);
}
export function block(area: string, owner: string, number: number, name: string, levels: [number, number], lots: readonly Lot[]): StreetBlock {
  if (!lots.length) throw new Error('Empty block ' + area);
  const trades: Record<string, KindId> = {};
  const rooms = streetSites(area, lots.map(([door, use, construction, , [x, y, z, turn], wide, deep]) => {
    const foot: V3 = [x, y, z];
    const id = area + '-' + door;
    const purpose = use === 'route' || use === 'fight' || use === 'home' || use === 'secret' ? use : 'trade';
    // The two ends of a court passage have their own surveyed approaches.
    // A bed or shop on the same open paving has a solid rear wall.
    const rear = construction === 'through' || (construction === 'court' && purpose === 'route');
    if (rear !== (purpose === 'route')) throw new Error('An unmeasured second exit in ' + id);
    if (use !== 'route' && use !== 'fight' && use !== 'home' && use !== 'secret') trades[id] = use;
    const [high, width, height] = wide >= 5.6 ? [2.92, 2.4, 2.42] : wide >= 4.1 ? [2.72, 1.86, 2.32] : [2.58, 1.62, 2.24];
    return { id, area, owner, foot, turn, wide, deep, high, purpose, construction, rear, hole: { wide: width, high: height } };
  }));
  const work = rooms.map((room, i) => {
    const point = workAt(room), service = lots[i][7];
    if (service) {
      const [x, y, z] = atSite(room, service[0], .03, -service[1]);
      point.at = { x, y, z };
    }
    return point;
  }), floors = rooms.map(walk);
  const points = floors.flatMap(({ min, max }) => [[min.x, min.y, min.z], [max.x, max.y, max.z]] as V3[]);
  const card: Card = {
    id: area, partOf: owner, number, name, open: true, stops: {},
    box: surround(points, .1, .1), walk: floors, interiors: rooms.map(inside),
    joins: work.map(({ door }, i) => ({ at: door, to: lots[i][3] })),
    spots: Object.fromEntries(work.map(({ door, facing }, i) => [lots[i][0], { at: door, facing }])),
  };
  return { card, levels, rooms, work, trades };
}
