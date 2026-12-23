// Mission 20: the hillside across from the tower's stair, house over house. The whole city switches off, and it is seen from here: it begins in the street below and goes up
// the hill, never in a line, for each window is somebody's hand on a handle. Four towers stand behind it and stay lit.
//
//   const hill = hillside();   things: hill.things   hill.lit.gone.value = 0.4   (0: all lit, 1: all dark)   hill.towers[2].power.value = 0
import type * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { Shape, type Paint } from '../../look/parts/shape';
import { PLAIN, type Piece } from '../../look/towers/clothe';
import { abs, float, floor, mix, positionWorld, smoothstep, step, vec3 } from '../../look/tsl';
import { Lit } from '../roof/lit';
import { block, crown, dice, FLOOR, HERE, hueOf, sign, STOREY, town } from '../roof/town';

export const HILL = {
  /** its rows of houses: how many, how far off the first stands and how far apart they are (m), how high the first one's foot is, and how much higher the next */ rows: 13, off: 58, apart: 17, foot: -52, up: 7.3,
  /** from here to there along the stair (m) */ from: -170, to: 110, /** between these heights the dark goes up (m), and so much of the hill is in the middle of it at once, 0 to 1 */ low: -33, high: 57, band: 0.4,
  /** how many homes have their lamp on: on the hill, and in the towers */ homes: 0.95, tall: 4, /** night air between its rows: what comes through from the last of them, and how much of the air's own blue lies over it */ far: 0.5, air: [0.012, 0.018, 0.034],
  /** the four towers that stay lit: how far off, where along it, how wide and how high over the stair's foot */ towers: [[330, -150, 13, 104], [345, -88, 11, 128], [350, -20, 14, 116], [335, 48, 12, 138]] as const,
} as const;
const HOT: Paint = { scan: 'plain', tint: [1, 0.7, 0.38], glow: 1 };
export interface Hill { lit: Lit; towers: Lit[]; things: THREE.Object3D[]; /** its houses, row after row */ houses: readonly Piece[] }
/** How much of a storey is still lit, when the hill is so far `gone`: 0 to 1. `y` in the hill's own frame (m). The shader has the same */
export function stays(gone: number, y: number): number { const { low, high, band } = HILL, h = Math.min(1, Math.max(0, (y - low) / (high - low))), front = gone * (1 + band), t = Math.min(1, Math.max(0, (h - front + band) / band)); return t * t * (3 - 2 * t); }

/** Seen from -x: every house shows its front to the stair */
export function hillside(at: Vec = { x: 0, y: 0, z: 0 }, clock = 23.9): Hill {
  const die = dice(11), houses: Piece[] = [], more: Piece[] = [], lit = new Lit(), towers = HILL.towers.map(() => new Lit());
  for (let row = 0; row < HILL.rows; row++) {
    const low = HILL.foot + row * HILL.up, x0 = HILL.off + row * HILL.apart; more.push(block(x0 - 7, x0 + 11, low - 14, low, HILL.from - 20, HILL.to + 20, [0.3, 0.29, 0.28], PLAIN));
    for (let z = HILL.from + 6 * die(); z < HILL.to;) {
      const w = 3.6 + 3.4 * die(), high = 8 + 13 * die() * die() + (row > 8 ? 4 * die() : 0), x = x0 + 7 * (die() - 0.5), y = low + 3 * (die() - 0.5), mid = z + w, b = block(x, x + 9, y - 6, y + high, mid - w, mid + w, hueOf(die)); z += 2 * w + 0.4 + 2.2 * die(); houses.push(b);
      // (a third of them have another two to four storeys on a smaller plan, put on later and in another colour)
      if (die() < 0.34) { const h = 6 + 6 * die(), u = w * (0.45 + 0.35 * die()), m = mid + (die() - 0.5) * 2 * (w - u); houses.push(block(x + 1.4, x + 8, y + high, y + high + h, m - u, m + u, hueOf(die))); } if (die() < 0.2) more.push(...sign(b, 'x', -1, die)); if (row > 8) more.push(...crown(b, die));
    }
  }
  for (const [x, z, w, high] of HILL.towers) { const b = block(x, x + 22, -81, high, z - w, z + w, [0.5, 0.47, 0.41]); houses.push(b, block(x + 3, x + 18, high, high + 6, z - w * 0.6, z + w * 0.6, [0.4, 0.38, 0.35])); more.push(...crown(b, die), ...crown(b, die)); }
  // the light, storey by storey: the hill's by how far it has gone, and each tower's by its own
  const { low, high, band, homes, tall } = HILL, h = STOREY.sub(low).div(high - low).clamp(0, 1), front = lit.gone.mul(1 + band), hill = smoothstep(front.sub(band), front, h.add(0.0001)).mul(lit.power), tower = step(300, HERE.x), up = floor(positionWorld.y.div(FLOOR)).mul(FLOOR);
  let many = float(0), full = float(0); for (const [i, l] of towers.entries()) { const [, z, w] = HILL.towers[i]!, here = step(abs(HERE.z.sub(z)), w + 9).mul(l.power).mul(step(up, l.down)), left = float(1).sub(l.gone.clamp(0, 1)); many = many.add(here.mul(left.pow(2.2))) as typeof many; full = full.add(here.mul(step(l.gone, 1))) as typeof full; }
  // (row behind row, or it is one wall of windows: every one of them has a little more air before it, and the four towers no more than the last)
  const away = HERE.x.sub(HILL.off).div(HILL.rows * HILL.apart).clamp(0, 1);
  const things = town(houses, { far: (c) => c.mul(mix(float(1), HILL.far, away)).add(vec3(...HILL.air).mul(away)), line: [[0, 6, 16], [0, 12, 0], [0, 18, -20], [0, 34.6, 0]], seed: 'the hill', clock, lit: mix(hill.mul(homes), many.mul(tall), tower), power: mix(hill, full, tower) }, more);
  // (and in the fourth of them one window, with somebody at it: the last)
  if (things.length) { const own = new Shape(), [x, z, , top] = HILL.towers[3], y = top - 26, n = [[1, 1], [1, 1], [1, 1], [1, 1]] as const; own.quad([x - 0.3, y, z - 0.3], [x - 0.3, y, z + 1.5], [x - 0.3, y + 2.1, z + 1.5], [x - 0.3, y + 2.1, z - 0.3], HOT, { uv: n }); things.push(towers[3]!.mesh(own, [1.5, 1.28, 0.98], 'the last window', true)); }
  for (const t of things) t.position.set(at.x, at.y, at.z); return { lit, towers, things, houses };
}
