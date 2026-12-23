// The way down from the company's hoist to the street that was (mission 7, "7. The long way home"): three real roofs of the city, each a good deal lower than the one
// before, and a red lamp on each. The frame is the lift's (lift.ts: x and z from the car, -z the cliff), with y 0 the last roof. What stands round them is the ride's own
// cut of the city; here what is near the way down is solid as well.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { turn } from '../../core/physics';
import type { Solid } from '../../core/place';
import { block } from '../../kit/grey';
import { Green } from '../../look/green/green';
import { openRoofs, type RoofName } from '../../look/catalogue/roofs';
import { Shape, type Lamp, type Paint, type V3 } from '../../look/parts/shape';
import { airAt, around, dressed, sloping } from '../m6/city';
import { painted } from '../m6/furnish';

type Rows = NonNullable<Parameters<typeof around>[2]>;
/** the last roof's height in the cut; the hoist's deck and the three roofs in this place: middle, half sizes, turn (degrees) */
const FOOT = 57.5;
export const HOIST = { x: 7, y: 148.5, z: -4.5, half: 1.8 } as const;
export const ROOFS = [
  { x: 12.1, y: 103.1, z: -75.2, hx: 7.4, hz: 5.75, turn: 178 },
  { x: 42.8, y: 42.6, z: -32.8, hx: 4.65, hz: 5.75, turn: 169 },
  { x: 14.7, y: 0, z: -19.5, hx: 7.3, hz: 6, turn: 180 },
] as const;
/** the stair's hut on the last roof, with the door the cut hat hangs on */
export const DOOR = { x: 10.6, z: -19.5 } as const;
const HOUR = 19.3, SUN = 212, DECK: Paint = { scan: 'concrete-stained', tint: [0.85, 0.82, 0.76], grime: 0.7 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.7, 0.6, 0.5], grime: 0.6 }, STRAW: Paint = { scan: 'plain', tint: [0.72, 0.58, 0.34] }, RED: Paint = { scan: 'plain', tint: [1, 0.16, 0.08], glow: 1.4 };
const mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + 0.05, z }, facing });
const toward = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.atan2(b.x - a.x, b.z - a.z);
/** the lamp of roof `i`, over the middle of it: the one to steer for */
export const lampOf = (i: number): Vec => { const r = ROOFS[i]!; return { x: r.x, y: r.y + 3.4, z: r.z }; };
/** what stands on each: name, right, forward and turn, in the roof's own frame; nothing in the middle or at the edges he comes and goes by */
const ON: readonly (readonly [RoofName, number, number, number])[][] = [
  [['tank', 6, -4, 20], ['tank', 4.2, -4.6, 95], ['vent-cowl', -5.8, 3.9, 0], ['duct-bend', -5.2, -4.4, 90], ['cable-drum', 5.8, 3.4, 40]],
  [['cistern', 3.6, 4.4, 0], ['chimney', -3.6, 4.6, 0], ['vent-cowl', -3.4, -4.6, 60]],
  [['stair-house', -5.4, 0, 90], ['cistern', -6.2, 4.6, 0], ['signal', 6.4, 5.2, 0], ['repair-cart', 5.6, -4.8, 30], ['chimney', 5.4, 4.6, 0]],
];

/** Without what stands across the three goes: between the first two roofs that is one tower, and a glide straight at the lamp would end at its wall */
function clear(rows: Rows, way: readonly V3[]): Rows {
  return rows.filter(([x, y0, z, l, h, w, t]) => { const y = y0 - FOOT, a = (t * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a); return !way.slice(1).some(([bx, by, bz], i) => { const [ax, ay, az] = way[i]!; for (let k = 0.14; k < 0.9; k += 0.04) { const dx = ax + (bx - ax) * k - x, dz = az + (bz - az) * k - z, dy = ay + (by - ay) * k + 3 - y; if (Math.abs(c * dx - n * dz) < l / 2 + 3.5 && Math.abs(n * dx + c * dz) < w / 2 + 3.5 && Math.abs(dy) < h / 2 + 6) return !ROOFS.some((r) => Math.hypot(r.x - x, r.z - z) < 1); } return false; }); });
}

export const roofs: BuildPlace = async () => {
  const s = new Shape(), solids: Solid[] = [], lamps: Lamp[] = [], things: THREE.Object3D[] = [], { x: X, y: Y, z: Z, half: H } = HOIST, { default: cut } = await import('./lift-city.json'), way: V3[] = [[X, Y, Z], ...ROOFS.map((r): V3 => [r.x, r.y, r.z])], rows = clear(cut.rows as unknown as Rows, way);
  const deck = block(X - H, X + H, Y - 0.25, Y, Z - H, Z + H, 'floor'); solids.push(deck, block(X - H, X + H, Y, Y + 1.05, Z + H - 0.05, Z + H), ...[-1, 1].map((e) => block(X + e * H - 0.04, X + e * H + 0.04, Y, Y + 1.05, Z - H, Z + H)));
  s.box([X - H, Y - 0.25, Z - H], [X + H, Y, Z + H], IRON); for (const e of [-1, 1]) for (const h of [0.5, 1.02]) s.box([X + e * H - 0.03, Y + h, Z - H], [X + e * H + 0.03, Y + h + 0.05, Z + H], IRON); for (const x of [X - H, X + H]) for (const z of [Z - H, Z + H]) s.box([x - 0.04, Y - 6, z - 0.04], [x + 0.04, Y + 1.05, z + 0.04], IRON);
  s.box([X + 1.3, Y, Z + 1.2], [X + 1.5, Y + 3.4, Z + 1.4], IRON); s.tube([[X + 1.4, Y + 3.2, Z + 1.3], [X + 1.4, Y + 3.3, Z - 4]], 0.07, IRON, 8, true); s.tube([[X + 1.4, Y + 3.3, Z - 4], [X + 1.4, Y + 1.2, Z - 4]], 0.015, IRON, 5);
  // the roofs: a floor of their own, a low wall round the two sides nobody goes over, a lamp on a pole
  for (const [i, r] of ROOFS.entries()) {
    solids.push({ x: r.x, y: r.y - 1.5, z: r.z, hx: r.hx, hy: 1.5, hz: r.hz, rot: turn('y', (r.turn * Math.PI) / 180), tone: 'floor' });
    s.at([r.x, r.y, r.z], r.turn, () => { s.box([-r.hx, -0.3, -r.hz], [r.hx, 0, r.hz], DECK); s.tube([[0, 0, 0], [0, 3.3, 0]], 0.045, IRON, 8, true); s.tube([[0, 3.3, 0], [0, 3.55, 0]], 0.13, RED, 12, true); });
    solids.push(block(r.x - 0.06, r.x + 0.06, r.y, r.y + 3.3, r.z - 0.06, r.z + 0.06)); lamps.push({ at: [r.x, r.y + 3.2, r.z], colour: [1, 0.3, 0.16], power: 60, reach: 13, kind: 'lamp' });
  }
  // the cut hat, on the door of the last one: a wide straw cone with a piece gone out of its edge
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.15, 28, 1, true, 0.45, 2 * Math.PI - 0.75), new THREE.MeshStandardNodeMaterial({ color: 0xb8935a, roughness: 0.9, side: THREE.DoubleSide })); hat.position.set(DOOR.x + 0.16, 1.72, DOOR.z); hat.rotation.z = -Math.PI / 2; hat.castShadow = true; things.push(hat); s.tube([[DOOR.x + 0.02, 1.86, DOOR.z], [DOOR.x + 0.14, 1.88, DOOR.z]], 0.012, STRAW, 5);
  lamps.push({ at: [DOOR.x + 1.1, 2.7, DOOR.z], colour: [1, 0.78, 0.48], power: 26, reach: 6, kind: 'lamp' });
  // what is near the way down is solid, each piece with its own turn
  for (const [x, y0, z, l, h, w, t, , , , , , tilt] of rows) {
    const y = y0 - FOOT; if (tilt || Math.min(l, h, w) < 0.25) continue; const r = Math.hypot(l, w) / 2;
    if (way.slice(1).some(([bx, by, bz], i) => { const [ax, ay, az] = way[i]!, dx = bx - ax, dz = bz - az, k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * k - x, az + dz * k - z) < r + 14 && y + h / 2 > by - 12 && y - h / 2 < ay + 6; }) && !ROOFS.some((q) => Math.hypot(q.x - x, q.z - z) < 1 && Math.abs(y + h / 2 - q.y) < 3)) solids.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, rot: turn('y', (t * Math.PI) / 180), tone: 'wall' });
  }
  const hut = block(DOOR.x - 3.3, DOOR.x, 0, 2.9, DOOR.z - 1.65, DOOR.z + 1.65); solids.push(hut);
  if (painted()) {
    const props = await openRoofs(), g = new Green(); for (const [i, r] of ROOFS.entries()) for (const [name, right, on, t] of ON[i]!) { if (name === 'stair-house') { g.at([DOOR.x - 1.68, 0, DOOR.z], 90, () => props.put(g, name, { dirt: 0.3 })); continue; } const a = (r.turn * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a); g.at([r.x + c * right + n * on, r.y, r.z - n * right + c * on], r.turn + t, () => props.put(g, name, { dirt: 0.3 })); }
    const m = props.mesh(g); m.frustumCulled = false; things.push(m); around(s, -FOOT, sloping(rows)); things.push(dressed(way.map(([x, y, z]) => [x, y + 2, z] as const), airAt(HOUR, 0.6, 0.9, SUN), -FOOT, rows));
  }
  const [a, b, c] = ROOFS;
  return {
    look: { shapes: { roofs: s } }, things, ground: { solids }, solids: solids.filter((q) => !q.rot).map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz })), lamps, lights: { clock: HOUR, open: 1, bearing: SUN },
    marks: { start: mark(X, Y, Z + 0.8, toward(HOIST, a)), roof1: mark(a.x + 1.4, a.y, a.z + 1.4, toward(a, b)), roof2: mark(b.x - 1.2, b.y, b.z + 0.6, toward(b, c)), roof3: mark(c.x + 2, 0, c.z, -Math.PI / 2), door: mark(DOOR.x + 1, 0, DOOR.z, -Math.PI / 2) },
    box: { min: { x: -30, y: -20, z: -95 }, max: { x: 65, y: 160, z: 15 } }, gone: -26,
  };
};
