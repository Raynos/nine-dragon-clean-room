// What mission 7 brings to the way home over the roofs: the hoist's deck at the end of the lift's highest bridge, a red lamp on a pole on each of the three roofs, and on the last one the
// cut hat, on the door of the stair that leads down to the terrace. The roofs are the city's own (where.ts).
import * as THREE from 'three/webgpu';
import { type BoxCol, turn } from '../../core/physics';
import { block } from '../../kit/grey';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { HOIST, LAMPS, RAILS } from './where';

const IRON: Paint = { scan: 'metal-flaking', tint: [0.7, 0.6, 0.5], grime: 0.6 }, DECK: Paint = { scan: 'metal-sheet', tint: [0.7, 0.74, 0.72], grime: 0.5 }, RED: Paint = { scan: 'plain', tint: [1, 0.16, 0.08], glow: 1.4 };
const { x: X, y: Y, z: Z, half: H } = HOIST;
/** the deck, its three rails, and the hoist over its open side (the lift's metres, over the foot of its rails) */
export function drawHoist(s: Shape): void {
  s.box([X - H, Y - 0.2, Z - H], [X + H, Y, Z + H], DECK); for (const x of [X - H + 0.2, X, X + H - 0.2]) s.tube([[x, Y - 0.2, Z - H + 0.3], [x, Y - 2.6, Z + H + 0.2]], 0.06, IRON, 6);
  for (const e of [-1, 1]) for (const h of [0.5, 1.02]) s.box([X + e * H - 0.03, Y + h, Z - H], [X + e * H + 0.03, Y + h + 0.05, Z + H], IRON); for (const x of [X - H, X + H]) for (const z of [Z - H, Z, Z + H]) s.box([x - 0.03, Y, z - 0.03], [x + 0.03, Y + 1.07, z + 0.03], IRON);
  const x = X + 1.3, z = Z + 1.2, end: V3 = [x, Y + 3.3, Z - H - 1.6]; s.box([x - 0.08, Y, z - 0.08], [x + 0.08, Y + 3.4, z + 0.08], IRON); s.tube([[x, Y + 3.2, z], end], 0.07, IRON, 8, true); s.tube([[x, Y + 2.2, z], [x, Y + 3.2, z - 1.6]], 0.04, IRON, 6);
  s.tube([end, [end[0], Y + 1.4, end[2]]], 0.014, DECK, 5); s.tube([[end[0], Y + 1.4, end[2]], [end[0] + 0.1, Y + 1.26, end[2]], [end[0], Y + 1.15, end[2]], [end[0] - 0.08, Y + 1.24, end[2]]], 0.022, DECK, 6);
}
export const hoistSolids = (): BoxCol[] => [block(X - H, X + H, Y - 0.2, Y, Z - H, Z + H), ...[-1, 1].map((e) => block(X + e * H - 0.04, X + e * H + 0.04, Y, Y + 1.05, Z - H, Z + H)), block(X - H, X + H, Y, Y + 2.2, Z + H, Z + H + 0.1)].map(({ x, y, z, hx, hy, hz }) => ({ ...RAILS.to(x, y, z), hx, hy, hz, rot: turn('y', RAILS.out) }));
/** the lamps on their poles, in the city's metres */
export function drawLamps(s: Shape): void {
  for (const { x, y, z } of LAMPS) { s.tube([[x, y - 3.4, z], [x, y - 0.1, z]], 0.045, IRON, 8, true); for (const a of [0.4, 2.5, 4.6]) s.tube([[x + 0.5 * Math.cos(a), y - 3.38, z + 0.5 * Math.sin(a)], [x, y - 2.5, z]], 0.02, IRON, 5); s.tube([[x, y - 0.1, z], [x, y + 0.16, z]], 0.14, RED, 12, true); }
}
/** a straw hat with a piece out of its brim, on a nail: in the metres of the stair's door */
export function hat(): THREE.Group {
  const straw = new THREE.MeshStandardNodeMaterial({ color: 0x86683f, roughness: 0.95, side: THREE.DoubleSide }), g = new THREE.Group(), GAP = 0.42; g.add(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.11, 28, 1, true), straw)); const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27, 0.05, 32, 1, true, 0.9, 2 * Math.PI - GAP), straw); brim.position.y = -0.08; g.add(brim);
  g.position.set(0.1, 1.72, 0.16); g.rotation.x = Math.PI / 2 - 0.12; g.traverse((o) => { o.castShadow = true; }); return g;
}
