// How the brass lift goes: a ride (src/core/rides.ts) straight down and up, in a cage like the washers' (../kite-lift). It leaves by itself with whoever stands in it, comes back for whoever waits at a
// landing, and its doors and gates are open only where it stands.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { BoxCol, Physics } from '../../core/physics';
import { Ride, drawn } from '../../core/rides';
import type { Shape } from '../../look/parts/shape';
import { cage, door } from '../kite-lift/made';
import { GATES } from './made';
import { CAGE, FOOT, HEAD } from './where';

const { half: h, high } = CAGE, wall = (x: number, z: number, hx: number, hz: number): BoxCol => ({ x, y: high / 2, z, hx, hy: high / 2, hz });
/** m from a landing's gate that he is seen waiting there */ const WAITS = 4.2;
export const make = (phys: Physics, start = 0, rides: () => boolean = () => true): Ride => new Ride(phys, {
  id: 'temple-yard', kind: 'lift', corners: [{ ...FOOT }, { ...HEAD }], stops: [{ id: 'foot', at: { ...FOOT }, doors: [0] }, { id: 'yard', at: { ...HEAD }, doors: [1] }], yaw: 0, speed: () => (rides() ? CAGE.pace : CAGE.empty),
  car: { boxes: [{ x: 0, y: -.1, z: 0, hx: h, hy: .1, hz: h }, wall(-h, 0, .04, h), wall(0, h, h, .04), { x: 0, y: high + .04, z: 0, hx: h, hy: .04, hz: h }], doors: [wall(h, 0, .04, h), wall(0, -h, h, .04)], hx: h, hz: h, slide: .7 },
}, start);
/** calls it to the landing he waits at; false: he waits at none, or it is there */
export function calls(ride: Ride, p: { x: number; y: number; z: number }): boolean { if (ride.aboard !== null) return false; const i = GATES.findIndex((g) => Math.hypot(p.x - g.x, p.z - g.z) < WAITS && Math.abs(p.y - (g.y - 1.35)) < 1.2); return i >= 0 && ride.at !== i && ride.send(ride.spec.stops[i]!.id); }
export function lift(): { movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; begin(game: Game): Extra } {
  let ride: Ride | null = null; const at = (): { x: number; y: number; z: number } => (ride ? drawn(ride.cars[0]!, 1) : FOOT), opens = (i: number): number => ride?.doorAt[0]?.[i] ?? 0, m90 = Math.PI / 2;
  return {
    movers: [
      { shape: cage(), at: (_, m) => { const { x, y, z } = at(); m.makeTranslation(x, y, z); } },
      { shape: door(), at: (_, m) => { const { x, y, z } = at(); m.makeRotationY(m90).setPosition(x + h, y + opens(0) * 2.25, z); } }, { shape: door(), at: (_, m) => { const { x, y, z } = at(); m.makeTranslation(x, y + opens(1) * 2.25, z - h); } },
      ...GATES.map((g, i) => ({ shape: door(), at: (_: number, m: THREE.Matrix4): void => { const up = Math.max(ride?.at === i ? opens(i) : 0, /* (for whoever stands in the shaft) */ ride?.letsOut[i] ?? 0) * 2.25; if (i) m.makeTranslation(g.x, g.y - g.hy + up, g.z); else m.makeRotationY(m90).setPosition(g.x, g.y - g.hy + up, g.z); } })),
    ],
    begin(game) {
      const { phys } = game.fight, { pos } = game.hero, own: Ride = make(phys, pos.y > (FOOT.y + HEAD.y) / 2 ? 1 : 0, (): boolean => own.aboard !== null); ride = own; game.rides.rides.push(own);
      const shut = GATES.map((g) => phys.addStatic([{ ...g }])); let went = false;
      return {
        tick() { if (game.hero.grounded) calls(own, game.hero.pos); const goes = own.at === null; if (goes !== went) game.sound(goes ? 'lever' : 'gong', at()); went = goes; shut.forEach((b, i) => { b.collider(0).setEnabled(own.inShaft !== i && (own.at !== i || (own.doorAt[0]?.[i] ?? 0) < .5)); }); },
        stop() { game.rides.rides.splice(game.rides.rides.indexOf(own), 1); for (const b of shut) phys.world.removeRigidBody(b); for (const c of own.cars) { phys.platforms.delete(c.body); phys.world.removeRigidBody(c.body); } if (ride === own) ride = null; },
      };
    },
  };
}
