// The freight yard as the city calls it when he comes near (src/zone/city/district.ts): what stands is in shapes.ts, how things stand in now.ts, and here is what moves by that:
// six cars from shed to shed, the engine, ten water cars with their hatches, the gate, and the brake in the signal box.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { HATCH, engine, hatch, leaf, lever, rolls, water } from './cars';
import { NOW } from './now';
import { car, gateOpen, rolling } from './train';
import { BRAKE, BOX, CARS, LINE, ROLLS, YARD } from './where';
import { zone } from './zone';

type At = (s: number, m: THREE.Matrix4) => void;
const AWAY = -400, turn = new THREE.Euler(), part = new THREE.Matrix4(), put = (m: THREE.Matrix4, x: number, y: number, z: number, yaw = 0): void => { m.makeRotationFromEuler(turn.set(0, yaw, 0, 'YXZ')).setPosition(x, y, z); };
/** (a car that has gone into a shed stands under the ground until it comes out again) */
const cart = (i: number): At => (_, m) => { const { x, z } = rolling(NOW.rolls ?? 0)[i]!; put(m, x, YARD + .01, z); };
const tank = (n: number): At => (_, m) => { const p = car(n, NOW.train); put(m, p.x, p.on ? YARD - .02 : AWAY, p.z, p.yaw); };
const lid = (n: number): At => (_, m) => { const p = car(n, NOW.train); put(m, p.x, p.on ? YARD - .02 : AWAY, p.z, p.yaw); part.makeRotationZ(p.open * 1.9).setPosition(HATCH.x, HATCH.y, 0); m.multiply(part); };
/** two leaves that open outwards, away from the city */
const gate = (e: 1 | -1): At => (_, m) => { put(m, LINE.x - e * 2.1, YARD, LINE.gate, (e > 0 ? 0 : Math.PI) - e * (NOW.gate ?? gateOpen(NOW.train)) * 1.75); };
const brake: At = (_, m) => { m.makeRotationX(-.35 + NOW.brake * .95).setPosition(BRAKE.x, BOX.floor, BRAKE.z); };

/** While they stand the cars are firm. While they roll the rules of the game push whoever is in their way (src/side/games/unseen.ts) */
function firm({ fight: { phys } }: Game): Extra {
  let on: ReturnType<typeof phys.addStatic> | null = null; const off = (): void => { if (on) phys.world.removeRigidBody(on); on = null; };
  const looks = (): void => { if (NOW.rolls !== null) off(); else on ??= phys.addStatic(rolling(0).map(({ x, z }) => ({ x, y: YARD + ROLLS.top / 2, z, hx: ROLLS.half, hy: ROLLS.top / 2, hz: ROLLS.long }))); };
  looks(); return { tick: looks, stop: off };
}
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, look, ...drawn } = await shapesOf(card.id, { phone }), lids = hatch(), wing = leaf(), all = Array.from({ length: CARS.n }, (_n, i) => i + 1);
  const movers = [...rolling(0).map((_c, i) => ({ shape: rolls(i), at: cart(i) })), { shape: engine(), at: tank(0) }, ...all.map((n) => ({ shape: water(n), at: tank(n) })), ...all.map((n) => ({ shape: lids, at: lid(n) })), { shape: wing, at: gate(1) }, { shape: wing, at: gate(-1) }, { shape: lever(), at: brake }];
  return { ...drawn, zone, look: { ...look, movers }, begin: firm };
}
