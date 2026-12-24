// What moves at the gate, for whoever sets it (mission 10) and whoever draws it (look.ts): how high the leaf hangs over the floor (m), and where the third roller stands
// (z of the hall; null: its crew have taken it in). As long as nobody plays there the leaf is down and the roller on its blocks.
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../pages/one/types';
import type { Fight } from '../../combat/fight';
import { Shape } from '../../look/parts/shape';
import { DRUM, GATE, inHall, leaf, roller } from './hall';
import { FLOOR } from './where';

export const RUNS: { up: number; drum: number | null } = { up: 0, drum: DRUM.z };
/** as it was before anybody played there */
export function rests(): void { RUNS.up = 0; RUNS.drum = DRUM.z; }

const A = GATE.turn * Math.PI / 180, /** m under the floor, where nobody sees it */ GONE = 40, turned = new THREE.Euler(0, 0, 0, 'YXZ');
const shapeOf = (draw: (s: Shape) => void): Shape => { const s = new Shape(); draw(s); return s; };
/** a place of the hall, and how far it has rolled there */
const place = (m: THREE.Matrix4, x: number, y: number, z: number, roll = 0): void => { const [a, b, c] = inHall(x, z, y); m.makeRotationFromEuler(turned.set(roll, A, 0)).setPosition(a, b, c); };
export const movers = (): { shape: Shape; at(t: number, m: THREE.Matrix4): void }[] => [
  { shape: shapeOf(leaf), at: (_, m) => { place(m, 0, RUNS.up, 0); } },
  { shape: shapeOf(roller), at: (_, m) => { const z = RUNS.drum; if (z === null) place(m, DRUM.x, -GONE, DRUM.z); else place(m, DRUM.x, DRUM.r + .02, z, (z - DRUM.z) / DRUM.r); } },
];
/** The roller stops whoever walks into it, as long as it stands on its blocks; while it rolls the mission puts him aside (src/one/m10/works.ts). What stops him at the
 *  gate is the wall's own piece, leaf or no leaf: nobody walks through there */
export function begin({ fight: { phys } }: { fight: Fight }): Extra {
  const body = phys.platform([{ x: 0, y: 0, z: 0, hx: DRUM.half, hy: DRUM.r, hz: DRUM.r * .8 }]), rot = { x: 0, y: Math.sin(A / 2), z: 0, w: Math.cos(A / 2) }, [x, , z] = inHall(DRUM.x, DRUM.z); let there: boolean | null = null;
  const stands = (): void => { const now = RUNS.drum === DRUM.z; if (now === there) return; there = now; phys.movePlatform(body, x, now ? FLOOR + DRUM.r : -900, z, rot); }; stands();
  return { tick: stands, stop() { phys.removeBody(body); } };
}
