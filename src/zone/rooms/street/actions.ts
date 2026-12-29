// A street room has no separate loading step. Give the existing room runner
// the same sill, depth and direction as the visible house. Its saved key
// remains district / permanent room id / action id if the order ever changes.
import { into, placeIn, type Does, type RoomCard } from '../card';
import type { Vec } from '../../../core/hook';
import type { Hands } from '../hands';
import type { InsideAt } from '../open/inside';
import type { BuiltRoom } from '../open/sites';
import { REVEAL, STEP, atSite } from './plan';

interface Words {
  name: string;
  word: string;
  lines: readonly [string, string];
}
export type Delivery = 'tea' | 'cake' | 'scales' | 'drawers' | 'paper' | 'song' | 'dice' | 'plate';
export type StreetTask = Words & (
  { purpose: 'secret'; what: Hands; item: Delivery } |
  { purpose: 'trade' | 'home' }
);
export type Book = Readonly<Record<string, StreetTask>>;
export const trinket = 'return-';
export const bench = { fromWall: .37, high: .815, reach: 1.13 };
export const shelf = { above: .9, offset: .42, depth: .126 };
export interface Returned { key: string; item: Delivery; at: Vec; yaw: number }
export interface Address extends InsideAt { delivered?: Returned }
const food = new Set(['noodles', 'cakes', 'roast', 'teahouse', 'grocer']);

function service(q: BuiltRoom, task: StreetTask): Address {
  const { site, made, people, inside } = q;
  const { id, area, foot, turn, aside = 0, wide, deep, high } = site;
  if (task.purpose !== site.purpose || (!inside && task.purpose !== 'secret'))
    throw new Error('No matching house for ' + id);
  const { word, lines, name } = task, staff = people[0], origin = deep / 2;
  const card: RoomCard = {
    street: true, id, name, only: lines[1], door: { at: foot, out: turn * Math.PI / 180 },
    behind: REVEAL, up: STEP, aside, size: [wide, deep, high - STEP],
    taste: task.purpose === 'home' ? 'old' : 'trade', lamps: [], pieces: [], does: [],
  };
  if (staff) {
    const { x, z } = into(card, staff.at), sits = staff.seat !== undefined;
    card.lives = [{ at: [x, z], turn: (staff.facing - card.door.out) * 180 / Math.PI, seed: made.line.seed,
      does: sits ? 'sit' : 'stand', seat: staff.seat, voice: staff.voice }];
  }
  const entry = task.purpose === 'secret' ? { x: 0, z: -origin + bench.reach } : into(card, inside!.at);
  const at: Does['at'] = [entry.x, entry.z];
  const duty: Does = task.purpose === 'secret'
    ? { id: trinket + task.item, at, word, coins: 1, says: lines, hands: { what: task.what, at: [0, bench.high - STEP, -origin + bench.fromWall] } }
    : { id: task.purpose, at, word, says: lines };
  card.does = [duty];
  const point = placeIn(card, ...at);
  const [x, y, z] = atSite(site, site.hole.wide / 2 + shelf.offset, shelf.above, shelf.depth);
  const delivered = task.purpose === 'secret'
    ? { key: area + '/' + id + '.' + duty.id, item: task.item, at: { x, y, z }, yaw: card.door.out }
    : undefined;
  return { id, name, of: area, card, word, kind: made.line.kind,
    at: point, by: inside?.by ?? placeIn(card, 0, -origin + bench.fromWall), seats: [], delivered };
}

export function activities(houses: readonly BuiltRoom[], book: Book): Address[] {
  const unused = new Set(Object.keys(book)), places: InsideAt[] = [];
  for (const q of houses) {
    const { id, purpose } = q.site;
    if (purpose === 'fight' || purpose === 'route') continue;
    const task = book[id];
    if (task) {
      unused.delete(id);
      places.push(service(q, task));
    } else if (purpose === 'trade' && q.inside && food.has(q.inside.kind)) {
      // Leave the native menu and spare seats with the food counter.
      places.push(q.inside);
    } else throw new Error('No activity inside ' + id);
  }
  if (unused.size) throw new Error('Activity without a room ' + [...unused].join(', '));
  return places;
}
