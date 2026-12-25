// The rope ferry of the floating market: a flat raft along the canal, hauled by the ferryman, who stands on the landing (people.ts). It leaves by itself with whoever stands on it, and comes back for
// whoever waits at a landing. Nothing holds him on it: who steps off beside the quay is in the water.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { BoxCol, Physics } from '../../core/physics';
import { Ride, drawn } from '../../core/rides';
import { hash2 } from '../../core/rng';
import { Shape, type Lamp, type Paint, type V3 } from '../../look/parts/shape';
import { paper } from './flats';
import { baths } from '../../play/bath';
import { BASIN, CANAL, DECK, FERRY, WATER } from './where';

const { west, east, z: LANE, long, wide } = FERRY, half = long / 2, w = wide / 2, OLD: Paint = { scan: 'wood-dark', tint: [1, .74, .5], grime: .6, wet: .4 }, TAR: Paint = { scan: 'wood-dark', tint: [.34, .28, .24], grime: .7, wet: .8 }, BLUE: Paint = { scan: 'wood-dark', tint: [.42, 1.05, .95], grime: .6, wet: .55 }, ROPE: Paint = { scan: 'plain', tint: [.34, .26, .16], grime: .4 };
/** m/s with somebody on it, and empty */ const PACE = 1.5, EMPTY = 3;
/** the rope it is hauled along, on its far side */ const LINE = { z: LANE - w - .06, up: 1.02, from: -33.1, to: -9.5 } as const;
/** the lantern on it, from its middle */ const LANTERN: V3 = [-half + .42, 1.98, -w + .1];
/** m from where it lies that he is seen waiting */ const WAITS = 4.5;

/** the raft, about its own middle: length along x */
export function raft(): Shape {
  const s = new Shape(), n = Math.round(long / .25), low = WATER - DECK - .28;
  for (let i = 0; i < n; i++) { const x = -half + i * long / n, t = .62 + hash2(i, 77) * .6; s.box([x + .006, -.05, -w], [x + long / n - .006, 0, w], { scan: 'wood-planks', tint: [.74 * t, .56 * t, .4 * t], grime: .6, wet: .45 }, { bevel: .006 }); }
  s.quad([-half + .5, low, w - .06], [half - .5, low, w - .06], [half, -.05, w - .02], [-half, -.05, w - .02], BLUE); s.quad([half - .5, low, -w + .06], [-half + .5, low, -w + .06], [-half, -.05, -w + .02], [half, -.05, -w + .02], BLUE);
  s.quad([half - .5, low, w - .06], [half - .5, low, -w + .06], [half, -.05, -w + .02], [half, -.05, w - .02], BLUE); s.quad([-half + .5, low, -w + .06], [-half + .5, low, w - .06], [-half, -.05, w - .02], [-half, -.05, -w + .02], BLUE);
  for (const e of [-1, 1]) { s.box([-half, -.14, e * w - .05], [half, .02, e * w + .05], TAR, { bevel: .02 }); s.box([e * half - .06, -.12, -w], [e * half + .06, .05, w], TAR, { bevel: .02 }); }
  // the rail on the far side, with the two rings the rope runs through, and one at either end
  const post = (x: number, z: number, high = .98): void => { s.tube([[x, -.1, z], [x, high, z]], .035, OLD, 7, true); }; for (const x of [-half + .12, 0, half - .12]) post(x, -w + .08); for (const e of [-1, 1]) { post(e * (half - .12), w - .5); s.tube([[e * (half - .12), .95, -w + .08], [e * (half - .12), .95, w - .5]], .028, OLD, 6); }
  for (const y of [.5, .95]) s.tube([[-half + .12, y, -w + .08], [half - .12, y, -w + .08]], .028, OLD, 6);
  for (const x of [-1.6, 1.6]) s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = i / 10 * 6.2832; return [x, LINE.up + Math.cos(a) * .07, -w - .06 + Math.sin(a) * .07]; }), .012, { scan: 'metal-flaking', tint: [.42, .4, .38] }, 5);
  s.tube([[-half + .14, 0, -w + .1], [-half + .14, 2.1, -w + .1], [-half + .4, 2.2, -w + .1]], .028, OLD, 6); s.at(LANTERN, 0, () => { paper(s, .15, [1, .42, .1]); }); s.box([.5, 0, -w + .16], [1.7, .42, -w + .5], OLD, { bevel: .02 }); s.lamps.length = 0; return s;
}
/** the rope and its two posts, for the worker */
export function line(s: Shape): void {
  const { z, up, from, to } = LINE; for (const x of [from, to]) s.tube([[x, WATER - .8, z], [x, DECK + up + .2, z]], .07, TAR, 8, true);
  s.tube(Array.from({ length: 13 }, (_, i): V3 => { const t = i / 12; return [from + (to - from) * t, DECK + up - .03 * Math.sin(t * Math.PI), z]; }), .016, ROPE, 5);
}
const col = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
export const make = (phys: Physics, start = 0, rides: () => boolean = () => true, /** somebody is in the water before it: it waits */ waits: () => boolean = () => false): Ride => new Ride(phys, {
  id: 'floating-market', kind: 'lift', corners: [{ x: west, y: DECK, z: LANE }, { x: east, y: DECK, z: LANE }], stops: [{ id: 'west', at: { x: west, y: DECK, z: LANE } }, { id: 'east', at: { x: east, y: DECK, z: LANE } }], yaw: 0, speed: () => (waits() ? STILL : rides() ? PACE : EMPTY),
  car: { boxes: [col(0, -.12, 0, half, .12, w), col(0, .5, -w + .06, half, .5, .05), ...[-1, 1].map((e) => col(e * (half - .1), .5, -.25, .05, .5, w - .25))], doors: [], hx: half, hz: w },
}, start);
/** (not nothing: how long a ride still takes is counted by it) */ const STILL = 1e-6, /** m before its bow: it runs on for 1.5, and stands 2 short of him */ AHEAD = 3.5, /** m: it has come up against him, and s until it turns round */ TOUCHES = .3, TURNS = 1.5;
/** He stands or swims in its lane, before the end that goes first: it waits until he is out. It came in over whoever was in the corner at its landing, and he did not get out again */
export function before(ride: Ride, p: { x: number; y: number; z: number }, ahead = AHEAD): boolean {
  if (ride.to === null || p.y > DECK - .3 || Math.abs(p.z - LANE) > w + .5) return false;
  const { x } = ride.cars[0]!.pose, off = (p.x - x) * Math.sign([west, east][ride.to]! - x) - half; return off > -.4 && off < ahead;
}
/** Once a tick: whoever leapt in right before its bow has it against him before it stands, and maybe a wall behind him: then it goes back where it came from. `was`: s it has stood so; the new time is given back */
export function yields(ride: Ride, p: { x: number; y: number; z: number }, was: number, dt: number): number {
  if (!before(ride, p, TOUCHES)) return 0; if (was + dt < TURNS) return was + dt; if (ride.aboard === null) ride.place(ride.s, 1 - ride.to!); return 0;
}
/** he stands in the basin or the canal */
export const wet = (p: { x: number; y: number; z: number }): boolean => p.y < DECK - .3 && p.y > WATER - 3 && [BASIN, CANAL].some((b) => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1);
/** calls it to the landing he waits at; false: he waits at none, or it is there */
export function calls(ride: Ride, p: { x: number; y: number; z: number }): boolean { if (ride.aboard !== null) return false; const i = [west, east].findIndex((x) => Math.abs(p.x - x) < WAITS && p.z > LANE + w - .3 && p.z < LANE + w + 3.4 && Math.abs(p.y - DECK) < 1.2); return i >= 0 && ride.at !== i && ride.send(ride.spec.stops[i]!.id); }
export function ferry(): { /** the lantern on its bow post, where it is now */ lantern: Lamp; movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; begin(game: Game): Extra } {
  const hangs: [number, number, number] = [west + LANTERN[0], DECK + LANTERN[1], LANE + LANTERN[2]], lantern: Lamp = { at: hangs, colour: [1, .5, .18], power: 16, reach: 8, kind: 'lamp' };
  let ride: Ride | null = null; const at = (): { x: number; y: number; z: number } => (ride ? drawn(ride.cars[0]!, 1) : { x: west, y: DECK, z: LANE });
  return {
    lantern, movers: [{ shape: raft(), at: (_, m) => { const { x, y, z } = at(); m.makeTranslation(x, y, z); hangs[0] = x + LANTERN[0]; hangs[1] = y + LANTERN[1]; hangs[2] = z + LANTERN[2]; } }],
    begin(game) {
      const { phys } = game.fight, own: Ride = make(phys, game.hero.pos.x > (west + east) / 2 ? 1 : 0, (): boolean => own.aboard !== null, () => before(own, game.hero.pos)); ride = own; game.rides.rides.push(own); let went = false, stood = 0; baths.add(wet);
      return {
        tick(dt = 1 / 60) { stood = yields(own, game.hero.pos, stood, dt); if (game.hero.grounded) calls(own, game.hero.pos); const goes = own.at === null; if (goes !== went && Math.hypot(game.hero.pos.x - at().x, game.hero.pos.z - LANE) < 25) game.sound(goes ? 'lever' : 'land_heavy', at()); went = goes; },
        stop() { baths.delete(wet); game.rides.rides.splice(game.rides.rides.indexOf(own), 1); for (const c of own.cars) { phys.platforms.delete(c.body); phys.world.removeRigidBody(c.body); } if (ride === own) ride = null; },
      };
    },
  };
}
