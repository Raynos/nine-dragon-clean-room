// The keys are still on the rack. Each empty flat has a different pair
// of installed objects and a second, unfilled, mark in the same room.
// There are no household lights, waiting figures, ghosts or voices.
import { dice } from '../../look/stand/street';
import { seedOf } from '../../look/things/all';
import { finished, Floor, type Made } from '../../zone/rooms/open/room';
import { assembleRooms, type BuiltRoom, type RoomRecord } from '../../zone/rooms/open/sites';
import type { StreetSite } from '../../zone/rooms/street/plan';
import { roomRecord, type Life } from '../../zone/rooms/street/rooms';
import { area, rooms, street } from './plan';

const installed: Record<string, readonly [againstBack: string, besideDoor: string]> = {
  address: ['pigeonholes with doors', 'taped cartons'],
  bellpull: ['a door on crates', 'round steel stool'],
  shoe: ['shoe rack', 'slatted bench'],
  socket: ['round-shouldered fridge', 'two rings on a tiled block'],
  broom: ['steel angle shelf', 'zinc pail'],
  mirror: ['wardrobe with a mirror', 'wooden stool'],
  rail: ['clothes rail', 'iron bed'],
  valance: ['plank bed', 'cloth wardrobe'],
  basin: ['enamel basin on a stand', 'blue water drum'],
  drain: ['stone trough', 'enamel sink on pipe legs'],
  enamel: ['gas range', 'china cabinet'],
  towel: ['high-tank toilet', 'enamel basin on a stand'],
  shade: ['standing fan', 'slatted bench'],
  switch: ['company wardrobe', 'school desk'],
  mantle: ['box fan on a cabinet', 'bamboo stool'],
  model: ['folding table', 'plank bed'],
  double: ['folding table', 'steel bunk'],
  deed: ['filing cabinets', 'desk with pigeonholes'],
};
export const labelOf = (q: StreetSite): string => q.id.slice(area.length + 1);
function flat(q: StreetSite, life: Life): Made {
  const { id, wide, deep, high, hole } = q, seed = seedOf(q.id) % 100000;
  const [rack, side] = installed[labelOf(q)]!, f = new Floor(wide, deep, high, hole.wide, 0, dice(seed * 97), seed);
  const right = seed % 2 === 1;
  f.way(-.45, -2.64, .45, -.3);
  if (!f.at('back', rack, wide / 2 + (right ? -.72 : .72)) ||
      !f.at(right ? 'right' : 'left', side, right ? 2.63 : 1.37))
    throw new Error('A missing fitting in ' + id);
  f.use('inspection', 'listen', 0, -2.24, 180, 'Check the installation');
  return finished({ id, seed, wide, deep, high, hole, kind: 'home' }, {
    ...f, taste: 'company', cloth: life.cloth, finish: seed % 23,
  });
}

const blue = [.24, .41, .44] as const, paper = [.848, .709, .424] as const;
const warm = [1, .817, .609] as const;
function record(q: StreetSite): RoomRecord {
  const trade = street.trades[q.id] ?? 'home', life: Life = {
    trade, cloth: paper, trim: blue, warm, footway: true, setDown: q.purpose === 'home' || undefined,
  };
  const record = roomRecord(q, life);
  return { ...record, ...(q.purpose === 'home' && { make: () => flat(q, life) }), people: () => [] };
}

let made: BuiltRoom[] | undefined;
export function houses(): BuiltRoom[] {
  return made ??= assembleRooms(area, rooms.map(record));
}
