// The slopes: streets that climb and lean with walls along them, 3 to 30%, a stair against a wall, a bend, and a hill with
// houses on it. The first thing any controller for a city on a hillside has to walk.
import type { BoxCol } from '../../core/physics';
import type { Label, Solid, Tone } from '../../core/place';
import type { Built, Ground, Station } from '../ground';

export const Y = 250;
const LEANS = [0.03, 0.1, 0.2, 0.3], WIDE = 9, LONG = 26;
/** each lane climbs this much along itself, and leans to its wall on the right by its number */
const CLIMBS = [0.1, 0.3];

/** a slab whose top is the plane y = at + ax·x + az·z about its middle */
export function slab(x: number, y: number, z: number, hx: number, hz: number, ax: number, az: number, tone: Tone = 'floor'): Solid {
  const d = Math.hypot(ax, 1, az), nx = -ax / d, ny = 1 / d, nz = -az / d, s = Math.hypot(nx, nz), a = Math.asin(s) / 2, k = s ? Math.sin(a) / s : 0, hy = 0.4;
  return { tone, x: x - nx * hy, y: y - ny * hy, z: z - nz * hy, hx, hy, hz, rot: { x: nz * k, y: 0, z: -nx * k, w: Math.cos(a) } };
}
const box = (tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });

/** the hill east of the lanes: rises to the north, with a gully across it */
const hill = (x: number, z: number): number => Y + 24 * Math.max(0, Math.min(1, (-z + 40) / 150)) ** 1.3 + 3 * Math.sin(x / 13) * Math.max(0, Math.min(1, (-z + 40) / 40));

/** and the flat land under the lanes, half a metre over the foot of everything that stands on it: a quay where the hill begins */
const EDGE = 40, LOW = Y - 1.5, land = (x: number, z: number): number => (x < EDGE ? LOW : hill(x, z));

export function buildSlopes(): Built {
  const solids: Solid[] = [], labels: Label[] = [], stations: Station[] = [{ id: 'start', name: 'Foot of the lanes', at: { x: 0, y: Y + 0.05, z: 16 }, facing: Math.PI }];
  solids.push(box('floor', -86, 40, Y - 2, Y, 0, 60));
  let x = -80;
  for (const climb of CLIMBS) for (const lean of LEANS) {
    // the lane falls to the wall on its right, where it meets the floor: that is the side to come in at
    const mid = x + WIDE / 2, top = climb * LONG;
    solids.push(slab(mid, Y + 0.1 + top / 2 + lean * (WIDE / 2), -LONG / 2, WIDE / 2 + 0.6, LONG / 2 + 1.2, -lean, -climb));
    solids.push(box('wall', x + WIDE, x + WIDE + 0.8, Y - 2, Y + top + 6, -LONG - 1, 6));
    labels.push({ text: `climbs ${climb * 100}%, leans ${lean * 100}%`, x: mid, y: Y + 4.5, z: 1.5 });
    x += WIDE + 0.8;
  }
  // a stair hard against a wall, then a bend in the wall, 20 degrees
  for (let i = 0; i < 20; i++) solids.push(box('floor', 4, 9, Y, Y + 0.18 * (i + 1), -7.4 - 0.36 * 20 + 0.0, -0.36 * i));
  solids.push(box('wall', 9, 9.8, Y - 2, Y + 9, -15, 1));
  const t = 0.35, half = 9;
  solids.push({ tone: 'wall', x: 28 - half * Math.sin(t), y: Y + 3, z: -6 - half * Math.cos(t) + 12, hx: 0.4, hy: 5, hz: half, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } });
  solids.push(box('wall', 27.6, 28.4, Y - 2, Y + 8, 6, 30));
  labels.push({ text: 'a stair against a wall', x: 6.5, y: Y + 4.5, z: 1 }, { text: 'a wall that bends', x: 26, y: Y + 4.5, z: 24 });
  // houses down the hill, each from the lowest ground under it, close enough to make lanes of
  const houses: BoxCol[] = [];
  for (let k = 0; k < 6; k++) for (let i = 0; i < 6; i++) {
    const hx = 3.4 + ((i * 7 + k * 5) % 4) * 0.4, hz = 4 + ((i * 3 + k * 11) % 5) * 0.4, cx = 52 + i * 11 + (k % 2) * 3, cz = 14 - k * 21, low = Math.min(...[-1, 1].flatMap((a) => [-1, 1].map((b) => hill(cx + a * hx, cz + b * hz)))) - 1, tall = 8 + ((i * 5 + k * 3) % 5) * 3.5;
    solids.push(box('wall', cx - hx, cx + hx, low, low + tall, cz - hz, cz + hz)); houses.push(solids[solids.length - 1]);
  }
  stations.push({ id: 'steep', name: 'The steepest lane', at: { x: x - WIDE / 2 - 0.8, y: Y + 0.05, z: 5 }, facing: Math.PI }, { id: 'stair', name: 'The stair', at: { x: 7, y: Y + 0.05, z: 5 }, facing: Math.PI }, { id: 'hill', name: 'The hill', at: { x: 46.5, y: hill(46.5, 46) + 0.05, z: 46 }, facing: Math.PI });
  return { geo: { solids, anchors: [], updrafts: [], labels, spawn: stations[0].at }, land: { height: land, x0: -96, z0: -128, x1: 128, z1: 72 }, stations };
}
export const grounds: Ground[] = [{ id: 'slopes', name: 'Slopes with walls', make: buildSlopes }];
