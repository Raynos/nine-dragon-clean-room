// Six courses around the open shaft. Read clockwise, starting beside the
// east staircase. The west stair is opposite it. A missing pair on the
// bottom course leaves the original landing open to receive a full door.
import type { V3 } from '../../look/parts/shape';
import { block, type Lot } from '../../zone/rooms/street/block';
import { place } from '../../zone/rooms/street/plan';
import { card as tower } from '../new-tower/card';
import { TOWER, Y } from '../new-tower/plan';

export const area = 'receiving-floors', owner = tower.id;
export const opens = tower.ways!.find(w => w.until)!.until!;
export const STOREY = 3.4, INNER = 10, FRONT = 12.04, OUTER = 18.45;
export const tangent = Math.tan(Math.PI / 8);
export const floor = (i: number) => Y + STOREY * i;
export const pivot = (i: number): V3 => [TOWER.x, floor(i), TOWER.z];
export const turn = (face: number) => -90 - face * 45;
export const faces = [1, 2, 3, 5, 6, 7];
type Use = 'route' | 'home' | 'fight' | 'secret' | 'tailor' | 'repair' | 'hardware';
type Pair = readonly [first: string, a: Use, second: string, b: Use];
const rows: readonly (readonly (Pair | null)[])[] = [
  // Receiving and inspection.
  [['plumb', 'fight', 'hinges', 'hardware'], ['trolley', 'route', 'address', 'home'],
   ['dispatch', 'secret', 'cradle', 'fight'], null,
   ['bellpull', 'home', 'sling', 'route'], ['crate', 'route', 'barrow', 'route']],
  // The demonstration flats, with one missing set of keys.
  [['shoe', 'home', 'runner', 'route'], ['closer', 'fight', 'springs', 'repair'],
   ['tray', 'route', 'socket', 'home'], ['bolt', 'fight', 'copies', 'secret'],
   ['long-key', 'route', 'short-key', 'route'], ['broom', 'home', 'mirror', 'home']],
  // A seam down the centre of a curtain.
  [['cord', 'fight', 'shuttle', 'secret'], ['cloth', 'route', 'rail', 'home'],
   ['ties', 'tailor', 'weight', 'fight'], ['valance', 'home', 'pattern', 'secret'],
   ['selvedge', 'route', 'fringe', 'route'], ['reel', 'fight', 'hooks', 'hardware']],
  // The pipes have never run.
  [['waste', 'route', 'clean', 'route'], ['valve', 'fight', 'nozzle', 'hardware'],
   ['basin', 'home', 'drain', 'home'], ['gauge', 'secret', 'hammer', 'fight'],
   ['enamel', 'home', 'riser', 'route'], ['rinse', 'secret', 'towel', 'home']],
  // Old light through a new window.
  [['tracing', 'secret', 'prism', 'fight'], ['shade', 'home', 'sun', 'route'],
   ['filament', 'repair', 'arc', 'fight'], ['moth', 'route', 'wick', 'route'],
   ['switch', 'home', 'mantle', 'home'], ['shutter', 'fight', 'blinds', 'tailor']],
  // Final inspection. No tenant ever signed the book.
  [['exit', 'route', 'seal', 'secret'], ['sample', 'secret', 'stamp', 'fight'],
   ['model', 'home', 'double', 'home'], ['forward', 'route', 'return', 'route'],
   ['inspection', 'fight', 'reader', 'repair'], ['deed', 'home', 'register', 'secret']],
];

export const levels = rows.map((_, i) => floor(i));
const size = (use: Use): readonly [number, number] =>
  use === 'fight' ? [6, 4.8] : use === 'home' ? [4.4, 4] : [3.2, 3.1];
function pair(q: Pair | null, i: number, face: number): Lot[] {
  if (!q) return [];
  const [first, a, second, b] = q, width = size(a)[0] + size(b)[0] + .32;
  if (width / 2 + .12 > FRONT * tangent) throw new Error('Crossing the next face at ' + first);
  const lot = (door: string, use: Use, sign: number): Lot => {
    const [wide, deep] = size(use), yaw = turn(face), side = sign * (width - wide) / 2;
    const [x, y, z] = place(pivot(i), yaw, [side, 0, -FRONT]);
    const inward = use === 'home' ? 2.24 : use === 'secret' ? deep - .83 : ['hardware', 'repair', 'tailor'].includes(use) ? .888 : 0;
    return [door, use, 'court', owner, [x, y, z, yaw], wide, deep, inward ? [0, inward] : undefined];
  };
  return [lot(first, a, -1), lot(second, b, 1)];
}

const lots = rows.flatMap((line, i) => line.flatMap((q, k) => pair(q, i, faces[k]!)));
export const street = block(area, owner, tower.number, tower.name, [17, 19], lots);
export const { rooms, work } = street;
