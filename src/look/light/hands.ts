// What people light when a street loses its power (row L7): hand lamps on counters and by doors, one after another, from the
// moment the last sign has gone until some nine seconds later. When the power is back they are put out again.
//
// Cost: one draw while any is lit, none before. Their light is lamps like any other (light.ts), each on a circuit of its own.
import * as THREE from 'three/webgpu';
import { attribute, vec3 } from 'three/tsl';
import { normalView } from '../tsl';
import type { Source } from './light';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type P3 = readonly [number, number, number];
/** at most so many, on the last circuits of the 256 */
export const HANDS = 16, FIRST = 240;
/** seconds in the dark until the last is lit, and until the eye is used to it */
export const USED = 9;
const FLAME: P3 = [1, 0.5, 0.16];

/** the lamps for CityLight, all out until `Hands.tick` lights them */
export const handLamps = (at: readonly P3[]): Source[] => at.slice(0, HANDS).map((p, i) => ({ at: p, colour: FLAME, power: 9, reach: 9, circuit: FIRST + i }));
/** when each is lit, seconds after the street went dark: spread evenly, and not in the order they stand in */
export function lightsAt(i: number, n: number): number { const own = (q: number): number => (q * 0.61803399) % 1; let place = 0; for (let q = 0; q < n; q++) if (own(q) < own(i)) place++; return (place + 0.5 + 0.35 * Math.sin(i * 12.9)) * (USED / n); }
/** how bright one burns: it catches in half a second and then trembles a little */
export const flame = (t: number, i: number): number => (t <= 0 ? 0 : Math.min(1, t / 0.5) * (0.92 + 0.05 * Math.sin(t * 7.3 + i) + 0.03 * Math.sin(t * 17.1 + i * 2)));

export class Hands {
  private readonly mesh: THREE.InstancedMesh; private readonly level: THREE.InstancedBufferAttribute; private readonly n: number; private readonly gone = new Float32Array(HANDS); private lit = 0;
  constructor(scene: THREE.Scene, at: readonly P3[]) {
    const n = (this.n = Math.min(HANDS, at.length)), g = new THREE.CylinderGeometry(0.055, 0.07, 0.17, 10), m = new THREE.MeshBasicNodeMaterial(); this.level = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); this.level.setUsage(THREE.DynamicDrawUsage); g.setAttribute('level', this.level);
    // (a flame behind glass: whitest where one looks straight at it)
    m.colorNode = vec3(...FLAME).mul((attribute('level', 'float') as N).mul((normalView as N).z.mul(7).add(2.5))); m.name = 'Hand lamp';
    this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.name = 'Light • hand lamps'; const q = new THREE.Matrix4(); at.slice(0, n).forEach((p, i) => this.mesh.setMatrixAt(i, q.makeTranslation(...p))); this.mesh.computeBoundingSphere(); this.mesh.visible = false; scene.add(this.mesh);
  }
  /** Once a frame: seconds the street has been dark, 0 while it has power. Writes the circuits; true when the grids should be made again: with every fourth lamp, and once all are lit or all are out. */
  tick(dark: number, dt: number, power: Float32Array): boolean {
    const { n, level } = this; let lit = 0;
    for (let i = 0; i < n; i++) { this.gone[i] = dark > 0 ? 1 : Math.max(0, this.gone[i] - dt / (1.5 + (i % 4))); const v = dark > 0 ? flame(dark - lightsAt(i, n), i) : power[FIRST + i] > 0 ? Math.min(power[FIRST + i], this.gone[i]) : 0; if (v > 0) lit++; if (v !== level.array[i]) { level.array[i] = v; level.needsUpdate = true; } power[FIRST + i] = v; }
    this.mesh.visible = lit > 0; const again = lit !== this.lit && (lit === n || lit % 4 === 0); this.lit = lit; return again;
  }
}
