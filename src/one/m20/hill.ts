// Mission 20: the hillside across from the tower's stair, house over house, and every window in it by itself. The whole city switches off, and it is seen from here:
// it begins in the street below and goes up the hill, never in a line, for each of them is somebody's hand on a handle. Four towers stand behind it and stay lit.
//
//   const hill = hillside();   things: hill.things   hill.lit.gone.value = 0.4   (0: all lit, 1: all dark)   hill.towers[2].power.value = 0
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { Shape, type Paint } from '../../look/parts/shape';
import { Lit } from '../roof/lit';

export const HILL = {
  /** its rows of houses: how many, how far off the first stands and how far apart they are (m), how high the first one's foot is, and how much higher the next */ rows: 13, off: 58, apart: 17, foot: -52, up: 9.4,
  /** from here to there along the stair (m) */ from: -170, to: 110, /** so much of a window's turn is its house's row, 0 to 1; the rest is whoever lives there */ order: 0.72,
  /** the four towers that stay lit: how far off, where along it, how wide and how high over the stair's foot */ towers: [[330, -150, 13, 104], [345, -88, 11, 128], [350, -20, 14, 116], [335, 48, 12, 138]] as const,
} as const;
const MASS: Paint = { scan: 'plain', tint: [0.05, 0.055, 0.07] }, HOT: Paint = { scan: 'plain', tint: [1, 0.7, 0.38], glow: 1 };
export interface Hill { lit: Lit; towers: Lit[]; things: THREE.Object3D[]; /** how many windows it has */ windows: number; /** the number each of them goes by */ order: readonly number[] }

/** Seen from -x: every house shows its front to the stair */
export function hillside(at: Vec = { x: 0, y: 0, z: 0 }): Hill {
  let q = 11; const die = (): number => { q = (q * 16807) % 2147483647; return q / 2147483647; };
  const mass = new Shape(), warm = new Shape(), cold = new Shape(), lit = new Lit(), order: number[] = [], pane = (to: Shape, x: number, y: number, z: number, w: number, h: number, n: number): void => { const uv = [[n, n], [n, n], [n, n], [n, n]] as const; to.quad([x, y, z - w], [x, y, z + w], [x, y + h, z + w], [x, y + h, z - w], HOT, { uv }); };
  for (let row = 0; row < HILL.rows; row++) for (let z = HILL.from + 6 * die(); z < HILL.to;) {
    const w = 3.6 + 3.4 * die(), high = 8 + 13 * die() * die() + (row > 8 ? 4 * die() : 0), x = HILL.off + row * HILL.apart + 7 * (die() - 0.5), y = HILL.foot + row * HILL.up + 3 * (die() - 0.5), mid = z + w; z += 2 * w + 0.4 + 2.2 * die();
    mass.box([x, y - 14, mid - w], [x + 9, y + high, mid + w], MASS, { skip: 'y' }); if (die() < 0.5) mass.box([x + 1.5, y + high, mid - w * 0.4], [x + 4, y + high + 1.6, mid + w * 0.1], MASS, { skip: 'y' });
    const cols = Math.max(2, Math.floor((2 * w - 0.8) / 1.9)), step = (2 * w - 0.8) / cols, house = die();
    for (let f = 0; f * 2.9 + 3 < high; f++) for (let c = 0; c < cols; c++) { if (die() < 0.26) continue; const n = 0.004 + 0.99 * ((HILL.order * row) / (HILL.rows - 1) + (1 - HILL.order) * (0.65 * house + 0.35 * die())); order.push(n); pane(die() < 0.82 ? warm : cold, x - 0.06, y + 1.1 + f * 2.9, mid - w + 0.4 + (c + 0.5) * step, 0.42 + 0.16 * die(), 1.25, n); }
  }
  const towers = HILL.towers.map(([x, z, w, high]) => { mass.box([x, -80, z - w], [x + 22, high, z + w], MASS, { skip: 'y' }); const own = new Shape(); for (let y = -30; y < high - 3; y += 3.6) for (let c = -w + 1.4; c < w - 0.8; c += 2.4) if (die() < 0.93) pane(own, x - 0.08, y, z + c, 0.86, 2.1, 0.99 * die()); /* (and one window at which somebody stands) */ pane(own, x - 0.1, high - 26, z + 0.6, 0.9, 2.1, 1); return own; });
  const seen = typeof document !== 'undefined', lits = towers.map(() => new Lit()), things: THREE.Object3D[] = []; if (seen) { const m = new THREE.Mesh(mass.build(), new THREE.MeshBasicNodeMaterial({ color: 0x090c13 })); m.name = 'the hill'; m.frustumCulled = false; things.push(m, lit.mesh(warm, [1.25, 0.78, 0.38], 'the windows of the hill', true), lit.mesh(cold, [0.78, 0.9, 1.05], 'its colder windows', true), ...towers.map((t, i) => lits[i]!.mesh(t, [1.5, 1.28, 0.98], `tower ${i + 1}`, true))); for (const t of things) t.position.set(at.x, at.y, at.z); }
  return { lit, towers: lits, things, windows: order.length, order };
}
