// How the sky cable goes (src/core/rides.ts): it leaves by itself with whoever stands in it, hurries over the edge and takes its time over the middle; it comes back for whoever waits at a landing. Its
// sides are as high as one's waist, and nothing stands over them: whoever wants to, jumps out.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { BoxCol, Physics } from '../../core/physics';
import { Ride, drawn, toCar } from '../../core/rides';
import { PAGE } from '../../sound/page';
import type { Shape } from '../../look/parts/shape';
import { barred, cabin, gate, lid } from './made';
import { Riders } from './riders';
import { bed, type Bed } from './sound';
import { moving, wavers } from './village';
import { CABIN, END, GATES, LINE, PACE, TOP, YAW } from './where';

const { hx, hz, high, rail, gate: g } = CABIN, H = rail / 2, box = (x: number, y: number, z: number, a: number, b: number, c: number): BoxCol => ({ x, y, z, hx: a, hy: b, hz: c }), smooth = (k: number): number => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
/** the seats along both sides: x, z from, to */
export const SEATS = [[1.4, -2.1, .3], [-1.4, -.3, 2.1]] as const;
/** how fast at so much of its way (0 to 1), with him in it */
export const paceAt = (k: number): number => PACE.quick + (PACE.slow - PACE.quick) * smooth((k - .22) / .14) * smooth((.8 - k) / .14);
/** m from a landing's gate that he is seen waiting there; and an empty cabin that is farther off than he sees well comes from so near */
const NONE = new THREE.Vector3(1e-4, 1e-4, 1e-4), WAITS = 5, FROM = 200, UNSEEN = 150;
export function make(phys: Physics, start = 0): Ride {
  const own: Ride = new Ride(phys, {
    id: 'sky-cable', kind: 'lift', corners: LINE.map((p) => ({ ...p })), stops: [{ id: 'row', at: { ...TOP }, doors: [0] }, { id: 'tea', at: { ...END }, doors: [1] }], yaw: YAW, speed: () => (own.aboard === null ? PACE.empty : paceAt(own.s / own.track.length)),
    car: {
      boxes: [
        box(0, -.1, 0, hx, .1, hz), ...[-1, 1].flatMap((v) => [box(v * hx, H, 0, .05, H, hz), ...[-1, 1].map((e) => box(v * (hx + g) / 2, H, e * hz, (hx - g) / 2, H, .05))]),
        /* (solid as high as the side behind it: from the seat he walked out over that without a leap, with the whole city below) */ ...SEATS.map(([x, a, b]) => box(x, H, (a + b) / 2, .25, H, (b - a) / 2)), /* (its eaves are only to look at: whoever leaps from the rail has room for his head) */ box(0, high + .06, 0, hx - .35, .06, hz + .25),
      ],
      doors: [box(0, H, -hz, g, H, .05), box(0, H, hz, g, H, .05)], hx, hz, slide: .7,
    },
  }, start);
  return own;
}
/** calls it to the landing he waits at; false: he waits at none, or it is there or on its way */
export function calls(ride: Ride, p: { x: number; y: number; z: number }): boolean {
  if (ride.aboard !== null) return false;
  const i = GATES.findIndex(([x, y, z]) => Math.hypot(p.x - x, p.z - z) < WAITS && Math.abs(p.y - y) < 1.2); if (i < 0 || ride.at === i || ride.to === i) return false;
  return ride.bring(i, FROM, p, UNSEEN) || ride.send(ride.spec.stops[i]!.id);
}
export function lift(ropes?: { clears(yes: boolean): void }): { movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; begin(game: Game): Extra } {
  let ride: Ride | null = null, bare = false; const at = (): { x: number; y: number; z: number } => (ride ? drawn(ride.cars[0]!, 1) : TOP), opens = (i: number): number => ride?.doorAt[0]?.[i] ?? 0, s = Math.sin(YAW), c = Math.cos(YAW), DOWN = rail + .1;
  return {
    movers: [
      { shape: cabin(), at: (_, m) => { const { x, y, z } = at(); m.makeRotationY(YAW).setPosition(x, y, z); } },
      { shape: lid(), at: (_, m) => { const { x, y, z } = at(); m.makeRotationY(YAW).setPosition(x, y, z); if (bare) m.scale(NONE); } },
      ...moving(),
      // (its gates sink beside the boards, out of the way)
      ...[-1, 1].map((v, i) => ({ shape: gate(), at: (_: number, m: THREE.Matrix4): void => { const { x, y, z } = at(); m.makeRotationY(YAW).setPosition(x + s * v * hz, y - opens(i) * DOWN, z + c * v * hz); } })),
      ...GATES.map(([x, y, z], i) => ({ shape: gate(), at: (_: number, m: THREE.Matrix4): void => { m.makeRotationY(YAW).setPosition(x, y - (ride?.at === i ? opens(i) : 0) * DOWN, z); } })),
    ],
    begin(game) {
      const { phys } = game.fight, { cam, hero } = game, own = make(phys, hero.pos.x > 0 ? 1 : 0); ride = own; game.rides.rides.push(own);
      const shut: (ReturnType<Physics['addStatic']> | null)[] = GATES.map((_, i) => phys.addStatic(barred(i))), riders = new Riders(game, own), there = wavers(game, at); let went = false, mine = false, air: Bed | null = null;
      // (the lens goes through its low sides, so that he can look round as he likes)
      const lens = (on: boolean): void => { if (on === mine) return; mine = on; cam.riding = cam.aloft = on; };
      return {
        tick(dt) {
          if (hero.grounded) calls(own, hero.pos); const goes = own.at === null; if (goes !== went) game.sound(goes ? 'lever' : 'gong', at()); went = goes; lens(own.aboard !== null); riders.tick(dt); there.tick(dt);
          shut.forEach((b, i) => { const bars = own.at !== i || (own.doorAt[0]?.[i] ?? 0) < .5; if (bars === (b !== null)) return; if (b) phys.removeBody(b); shut[i] = bars ? phys.addStatic(barred(i)) : null; });
        },
        draw(dt) {
          // (from over the eaves the city is what he looks at, and not the roof)
          const up = own.aboard === null ? 0 : toCar(own.cars[0]!.pose, cam.eye).y; bare = up > high - (bare ? .3 : .1); ropes?.clears(bare); there.draw(dt); riders.draw(dt); if (!air) { const to = PAGE.audio?.into('ambience'); if (to) air = bed(to.ctx, to.to); } const p = at(); air?.tick(Math.hypot(hero.pos.x - p.x, hero.pos.y - p.y, hero.pos.z - p.z), own.v, own.aboard !== null);
        },
        stop() {
          lens(false); riders.stop(); there.stop(); air?.stop(); game.rides.rides.splice(game.rides.rides.indexOf(own), 1);
          for (const b of shut) if (b) phys.removeBody(b); for (const q of own.cars) { phys.platforms.delete(q.body); phys.world.removeRigidBody(q.body); } if (ride === own) ride = null;
        },
      };
    },
  };
}
