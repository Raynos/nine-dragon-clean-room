// The freight yard as the city calls it when he comes near (src/zone/city/district.ts): what stands is in shapes.ts, how things stand in now.ts, and here is what moves by that:
// six cars from shed to shed, the engine, ten water cars with their hatches, the gate, and the brake in the signal box.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { CUBE_HALF } from '../../core/space';
import { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { HATCH, engine, hatch, leaf, lever, rolls, water } from './cars';
import { NOW } from './now';
import { beyond } from './line';
import { car, gateOpen, rolling, type Pose } from './train';
import { BRAKE, BOX, CARS, LINE, ROLLS, YARD } from './where';
import { zone } from './zone';

type At = (s: number, m: THREE.Matrix4) => void;
const AWAY = -400, turn = new THREE.Euler(), size = new THREE.Vector3(), part = new THREE.Matrix4(), put = (m: THREE.Matrix4, x: number, y: number, z: number, yaw = 0): void => { m.makeRotationFromEuler(turn.set(0, yaw, 0, 'YXZ')).setPosition(x, y, z); };
/** (a car that has gone into a shed stands under the ground until it comes out again) */
const cart = (i: number): At => (_, m) => { const { x, z } = rolling(NOW.rolls ?? 0)[i]!, { long } = ROLLS, room = Math.min(1, (CUBE_HALF - .15 - (z - long)) / (long * 2));
  /* (the southern shed ends at the city's side, 3 m sooner than the car would: behind its curtain the car is pressed together, its front where it was) */ put(m, x, YARD + .01, z - long * (1 - room)); if (room < 1) m.scale(size.set(1, 1, room)); };
/** past the city's side a car of the train is drawn only in the films that need it */ const there = (p: Pose): boolean => p.on && (NOW.out || p.z + CARS.long / 2 + .5 < CUBE_HALF);
const tank = (n: number): At => (_, m) => { const p = car(n, NOW.train); put(m, p.x, there(p) ? YARD - .02 : AWAY, p.z, p.yaw); };
const lid = (n: number): At => (_, m) => { const p = car(n, NOW.train); put(m, p.x, there(p) ? YARD - .02 : AWAY, p.z, p.yaw); part.makeRotationZ(p.open * 1.9).setPosition(HATCH.x, HATCH.y, 0); m.multiply(part); };
/** two leaves that open outwards, away from the city */
const gate = (e: 1 | -1): At => (_, m) => { put(m, LINE.x - e * 2.1, NOW.out ? YARD : AWAY, LINE.gate, (e > 0 ? 0 : Math.PI) - e * (NOW.gate ?? gateOpen(NOW.train)) * 1.75); };
/** the line outside the city's side, with its platform and the two towers of the gate */ const past: At = (_, m) => { put(m, 0, NOW.out ? 0 : AWAY * 3, 0); };
const brake: At = (_, m) => { m.makeRotationX(-.35 + NOW.brake * .95).setPosition(BRAKE.x, BOX.floor, BRAKE.z); };

/** While they stand the cars are firm. While they roll the rules of the game push whoever is in their way (src/side/games/unseen.ts) */
function firm({ fight: { phys } }: Game): Extra {
  let on: ReturnType<typeof phys.addStatic> | null = null; const off = (): void => { if (on) phys.world.removeRigidBody(on); on = null; };
  const looks = (): void => { if (NOW.rolls !== null) off(); else on ??= phys.addStatic(rolling(0).map(({ x, z }) => ({ x, y: YARD + ROLLS.top / 2, z, hx: ROLLS.half, hy: ROLLS.top / 2, hz: ROLLS.long }))); };
  looks(); return { tick: looks, stop: off };
}
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, look, ...drawn } = await shapesOf(card.id, { phone }), lids = hatch(), wing = leaf(), out = new Shape(), all = Array.from({ length: CARS.n }, (_n, i) => i + 1);
  beyond(out); const movers = [{ shape: out, at: past }, ...rolling(0).map((_c, i) => ({ shape: rolls(i), at: cart(i) })), { shape: engine(), at: tank(0) }, ...all.map((n) => ({ shape: water(n), at: tank(n) })), ...all.map((n) => ({ shape: lids, at: lid(n) })), { shape: wing, at: gate(1) }, { shape: wing, at: gate(-1) }, { shape: lever(), at: brake }];
  return { ...drawn, lamps: [...drawn.lamps ?? [], ...out.lamps], zone, look: { ...look, movers }, begin: firm };
}
