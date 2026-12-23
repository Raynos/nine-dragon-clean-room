// The porters' hoist: the one load of The Well that may be he himself. A cradle on four slings under the terrace's end; whoever steps in is drawn up past the
// lanterns to the terrace, and steps out the way he came in. It comes down again for whoever waits below. The cradle is a ride (src/core/rides.ts).
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { Ride, drawn } from '../../core/rides';
import { CRADLE_FLOOR } from '../../look/catalogue/well';
import { Shape, type V3 } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';
import { shuts } from '../../zone/city/edge';
import type { Set4 } from './own';
import { AT, RAD, RING, TERRACE, on, round } from './where';

/** its middle in the terrace's own metres: along it from its middle, and from the tower's middle; half its width and depth; the boom's height; metres a second */
export const HOIST = { along: 7.24, r: 34.4, half: 0.85, deep: 0.65, boom: 9.7, pace: 1.35 } as const;
/** the gap in the rail at the terrace's end (street.ts): from the middle of its depth, inward */
export const GAP = { from: -1.55, to: -0.05 } as const;
/** a place in the terrace's metres */
const beside = (along: number, r: number, y = 0): V3 => on(TERRACE.deg, r, y, along);
export const MID = beside(HOIST.along, HOIST.r);
/** its open side looks to the terrace */
const TURN = TERRACE.deg - 90, YAW = TURN * RAD, TOP = TERRACE.y + 0.05, HOOK = 2.4;

/** Where the cradle waits, in the city's metres. It is a ride and no wall, so the floors knew nothing of it: the arrow along the street led straight into it, and up he went */
export const CRADLE: Solid = { tone: 'wall', x: AT.x + MID[0], y: AT.y + 0.6, z: AT.z + MID[2], hx: HOIST.half, hy: 0.6, hz: HOIST.deep, rot: { x: 0, y: Math.sin(YAW / 2), z: 0, w: Math.cos(YAW / 2) } };
/** what stands: the boom out of the houses' roofs, its stay and wheel, and a square painted on the paving, which says where a load comes down */
export function frame(s: Set4): void {
  const { shape } = s, [x, , z] = MID, deg = Math.atan2(x, z) / RAD, [bx, bz] = round(deg, RING.front + 0.4), y = HOIST.boom, w = HOIST.half + 0.14, d = HOIST.deep + 0.14;
  shape.tube([[bx, 0, bz], [bx, y + 2.9, bz]], 0.09, P.wood, 8); shape.tube([[bx, y - 0.3, bz], [x, y + 0.24, z]], 0.085, P.wood, 8); shape.tube([[bx, y + 2.7, bz], [x, y + 0.3, z]], 0.016, P.black, 4);
  shape.at([x, 0, z], TURN, () => { shape.tube([[-0.06, y, 0], [0.06, y, 0]], 0.19, P.iron, 16, true); for (const [a, b, c, e] of [[-w, -d, w, -d + 0.09], [-w, -d, -w + 0.09, d], [w - 0.09, -d, w, d]] as const) shape.box([a, 0.012, b], [c, 0.02, e], { ...P.red, tint: [1.9, 1.3, 0.3] }); });
  shape.lamp({ at: [x, 3.1, z], colour: [1, 0.72, 0.42], power: 9, reach: 5, kind: 'lamp' });
  // the terrace's rails at this end are solid beside the gap; the gap has a gate
  for (const [a, b] of [[-TERRACE.half + 2.6, GAP.from], [GAP.to, 4.15]] as const) { const m = beside(TERRACE.half - 0.05, (TERRACE.in + TERRACE.out) / 2 - (a + b) / 2, TERRACE.y + 0.55); s.solids.push({ x: m[0], y: m[1], z: m[2], hx: 0.05, hy: 0.55, hz: (b - a) / 2, rot: { x: 0, y: Math.sin((TERRACE.deg * RAD) / 2), z: 0, w: Math.cos((TERRACE.deg * RAD) / 2) }, tone: 'wall' } as Solid); }
}
/** What moves. `cradle`: the art, its foot at zero. The things in the tower's metres, the ride in the city's */
export function hoist(cradle: THREE.Object3D): { movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; draw(dt: number): void; begin(game: Game): Extra } {
  const { half: w, deep: d } = HOIST, foot = { x: AT.x + MID[0], y: AT.y + CRADLE_FLOOR, z: AT.z + MID[2] }, top = { ...foot, y: AT.y + TOP }, up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion().setFromAxisAngle(up, YAW), side = new THREE.Quaternion().setFromAxisAngle(up, TERRACE.deg * RAD), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  let ride: Ride | null = null, sunk = 0; const floor = (): number => (ride ? drawn(ride.cars[0]!, 1).y - AT.y : CRADLE_FLOOR);
  const rope = new Shape(); for (const q of [-0.05, 0.05]) rope.tube([[q, 0, 0], [q, 1, 0]], 0.012, { ...P.wood, tint: [0.75, 0.55, 0.32] }, 5);
  // the gate stands in the terrace's gap while the cradle is away, and sinks into the boards when it is there
  const gate = new Shape(), deep = (GAP.to - GAP.from) / 2, G = beside(TERRACE.half - 0.05, (TERRACE.in + TERRACE.out) / 2 - (GAP.from + GAP.to) / 2); for (const y of [0.55, 1.05]) gate.tube([[0, y, -deep], [0, y, deep]], 0.026, P.red, 6, true); for (const z of [-deep + 0.04, 0, deep - 0.04]) gate.tube([[0, 0.05, z], [0, 1.05, z]], 0.02, P.red, 6);
  cradle.position.set(MID[0], 0, MID[2]); cradle.rotation.y = YAW;
  return {
    movers: [
      { shape: rope, at: (_, m) => { const y = floor() + HOOK; m.compose(p.set(MID[0], y, MID[2]), turn, new THREE.Vector3(1, Math.max(0.1, HOIST.boom - y), 1)); } },
      { shape: gate, at: (_, m) => { m.compose(p.set(G[0], TOP - sunk * 1.15, G[2]), side, one); } },
    ],
    draw(dt) { sunk += ((ride?.at === 1 ? 1 : 0) - sunk) * Math.min(1, dt * 7); cradle.position.y = floor() - CRADLE_FLOOR; },
    begin(game) {
      const { phys } = game.fight, ways = game.fight.nav as unknown as { close?(min: Vec, max: Vec, by: string, on?: (x: number, y: number, z: number) => boolean): void; open?(by: string): void } | undefined, round = shuts(CRADLE); ways?.close?.(round.min, round.max, 'the-well hoist', round.on);
      const own = (ride = new Ride(phys, {
        id: 'the-well hoist', kind: 'lift', corners: [foot, top], stops: [{ id: 'street', at: foot }, { id: 'terrace', at: top }], yaw: YAW, speed: HOIST.pace,
        car: { boxes: [{ x: 0, y: -0.05, z: 0, hx: w, hy: 0.05, hz: d }, { x: 0, y: 0.5, z: -d + 0.03, hx: w, hy: 0.5, hz: 0.03 }, ...[-1, 1].map((q) => ({ x: q * (w - 0.03), y: 0.5, z: 0, hx: 0.03, hy: 0.5, hz: d }))], doors: [], hx: w, hz: d },
      })); game.rides.rides.push(own);
      const shut = phys.addStatic([{ x: AT.x + G[0], y: AT.y + TOP + 0.55, z: AT.z + G[2], hx: 0.05, hy: 0.55, hz: deep, rot: { x: 0, y: Math.sin((TERRACE.deg * RAD) / 2), z: 0, w: Math.cos((TERRACE.deg * RAD) / 2) } }]); let was = foot.y, went = false;
      return {
        tick() { const y = own.cars[0]!.pose.y, goes = Math.abs(y - was) > 1e-4; if (goes && !went) game.sound('lever', { x: foot.x, y, z: foot.z }); went = goes; was = y; shut.collider(0).setEnabled(own.at !== 1); },
        stop() { ways?.open?.('the-well hoist'); game.rides.rides.splice(game.rides.rides.indexOf(own), 1); phys.world.removeRigidBody(shut); for (const c of own.cars) { phys.platforms.delete(c.body); phys.world.removeRigidBody(c.body); } if (ride === own) ride = null; },
      };
    },
  };
}
