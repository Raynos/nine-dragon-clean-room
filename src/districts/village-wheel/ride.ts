// How the village's basket goes: a ride (src/core/rides.ts) straight up the cliff and down again. It leaves by itself with whoever stands in it and comes for whoever waits at a landing; and when nobody
// does, it goes by itself now and then with a load, so that the wheel turns for whoever looks up from below. The wheel and the drum turn as much as the rope runs.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { BoxCol, Physics } from '../../core/physics';
import { Ride, drawn } from '../../core/rides';
import type { Shape } from '../../look/parts/shape';
import { GATES, basket, drum, gate, rope, wheel } from './made';
import { CAGE, DRUM, FOOT, HEAD, WAITS, WHEEL } from './where';

const { half: h, high } = CAGE, wall = (x: number, z: number, hx: number, hz: number): BoxCol => ({ x, y: high / 2, z, hx, hy: high / 2, hz }), M90 = Math.PI / 2, UP = 2.15;
/** m from a landing's gate that he is seen waiting there */ const SEEN = 4.2;
export const make = (phys: Physics, start = 0, rides: () => boolean = () => true): Ride => new Ride(phys, {
  id: 'village-wheel', kind: 'lift', corners: [{ ...FOOT }, { ...HEAD }], stops: [{ id: 'row', at: { ...FOOT } }, { id: 'lip', at: { ...HEAD } }], yaw: 0, speed: () => (rides() ? CAGE.pace : CAGE.empty),
  car: { boxes: [{ x: 0, y: -.1, z: 0, hx: h, hy: .1, hz: h }, wall(h, 0, .04, h), wall(0, h, h, .04), wall(0, -h, h, .04), { x: 0, y: high + .04, z: 0, hx: h, hy: .04, hz: h }], doors: [wall(-h, 0, .04, h)], hx: h, hz: h, slide: .7 },
}, start);
/** the landing he waits at, or -1 */ const waitsAt = (p: { x: number; y: number; z: number }): number => GATES.findIndex((g) => Math.hypot(p.x - g.x, p.z - g.z) < SEEN && Math.abs(p.y - (g.y - 1.35)) < 1.2);
/** the basket as it stands or goes now, for the wheel, which is seen from afar and has a look of its own; null while he is far away */ let now: Ride | null = null;
const at = (): { x: number; y: number; z: number } => (now ? drawn(now.cars[0]!, 1) : FOOT);
/** the wheel and the drum, for the look that is always there (src/zone/city/skyline.ts) */
export const turns = (): { shape: Shape; at(s: number, m: THREE.Matrix4): void }[] => [
  { shape: wheel(), at: (_, m) => { m.makeRotationZ((FOOT.y - at().y) / (WHEEL.r + .1)).setPosition(WHEEL.x, WHEEL.y, WHEEL.z); } },
  { shape: drum(), at: (_, m) => { m.makeRotationZ((FOOT.y - at().y) / DRUM.r).setPosition(DRUM.x, DRUM.y, DRUM.z); } },
];
export function lift(): { movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; begin(game: Game): Extra } {
  const opens = (i: number): number => (now?.at === i ? now.doorAt[0]?.[0] ?? 0 : 0);
  return {
    movers: [
      { shape: basket(), at: (_, m) => { const { x, y, z } = at(); m.makeTranslation(x, y, z); } }, { shape: gate(), at: (_, m) => { const { x, y, z } = at(); m.makeRotationY(M90).setPosition(x - h, y + (now?.doorAt[0]?.[0] ?? 0) * UP, z); } },
      { shape: rope(), at: (_, m) => { const { x, y, z } = at(), from = y + CAGE.rope; m.makeScale(1, Math.max(.1, WHEEL.y - from), 1).setPosition(x, from, z); } },
      ...GATES.map((g, i) => ({ shape: gate(), at: (_: number, m: THREE.Matrix4): void => { m.makeRotationY(M90).setPosition(g.x, g.y - g.hy + opens(i) * UP, g.z); } })),
    ],
    begin(game) {
      const { phys } = game.fight, own: Ride = make(phys, game.hero.pos.y > (FOOT.y + HEAD.y) / 2 ? 1 : 0, (): boolean => own.aboard !== null); now = own; game.rides.rides.push(own); const shut = GATES.map((g) => phys.addStatic([{ ...g }])); let went = false, still = 0;
      return {
        tick(dt) {
          const goes = own.at === null, i = game.hero.grounded ? waitsAt(game.hero.pos) : -1; if (own.aboard === null) { if (i >= 0) { if (own.at !== i) own.send(own.spec.stops[i]!.id); still = 0; } else if (goes) still = 0; else if ((still += dt) > WAITS) { still = 0; own.send(own.spec.stops[own.at ? 0 : 1]!.id); } }
          if (goes !== went) game.sound(goes ? 'lever' : 'gong', at()); went = goes; shut.forEach((b, k) => { b.collider(0).setEnabled(opens(k) < .5); });
        },
        stop() { game.rides.rides.splice(game.rides.rides.indexOf(own), 1); for (const b of shut) phys.world.removeRigidBody(b); for (const c of own.cars) { phys.platforms.delete(c.body); phys.world.removeRigidBody(c.body); } if (now === own) now = null; },
      };
    },
  };
}
