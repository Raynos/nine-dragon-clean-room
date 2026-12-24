// The slag train: a small steam engine, two pots of red slag and a flat car on which one may ride. It keeps its own time between the workshops and the heap, whoever is there, and brakes for everybody
// on the rails: it never pushes anyone.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { BoxCol, Physics } from '../../core/physics';
import { Ride, drawn } from '../../core/rides';
import { Shape, type Lamp, type Paint, type V3 } from '../../look/parts/shape';
import { FIRE, IRON, luck, OCHRE, RUST, WOOD } from './made';
import { CAR, CHEST, HALF, RAILS, RIDES, round, STOPS, TOWER, Y } from './where';

const { hx: W, hz: L, floor: F, pitch, many, pace } = CAR, PER = 180 / Math.PI / RAILS.r, BLACK: Paint = { scan: 'metal-flaking', tint: [.24, .2, .19], wet: .5, grime: .8 }, HOT: Paint = { scan: 'plain', tint: [1, .5, .14], glow: .95 }, SKIN: Paint = { scan: 'plain', tint: [.9, .16, .03], glow: .4 }, CRUST: Paint = { scan: 'concrete-dark', tint: [.7, .4, .3], grime: .8 };
const WHERE = (deg: number): { x: number; y: number; z: number } => { const [x, z] = round(deg, RAILS.r); return { x, y: Y + F, z }; };
/** the corners of its way: the stops lie on two of them */ const ANGLES = (() => { const [a, b] = STOPS, fill = (p: number, q: number, n: number): number[] => Array.from({ length: n }, (_, i) => p + (q - p) * i / n); return [...fill(RAILS.from - 2, a, 8), ...fill(a, b, 60), ...fill(b, RAILS.to + 2, 8), RAILS.to + 2]; })();
/** how far before its end it looks for people, m; and how far beside the rails */ export const LOOKS = 4.2, BESIDE = 1.35;
/** Does someone stand on the rails before a train whose middle is at `deg` and that goes south (1) or north (-1)? */
export function blocked(deg: number, way: 1 | -1, who: { x: number; y: number; z: number }): boolean {
  if (Math.abs(who.y - Y) > 1.8) return false; const dx = who.x - TOWER.x, dz = who.z - TOWER.z; if (Math.abs(Math.hypot(dx, dz) - RAILS.r) > BESIDE) return false;
  const on = (Math.atan2(dz, dx) * 180 / Math.PI - deg) / PER * way; return on > HALF - .3 && on < HALF + LOOKS;
}
const col = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
export const make = (phys: Physics, start = 0, speed: () => number = () => pace): Ride => new Ride(phys, {
  id: 'pot-line', kind: 'rail', loop: false, corners: ANGLES.map(WHERE), stops: [{ id: 'workshops', at: WHERE(STOPS[0]) }, { id: 'heap', at: WHERE(STOPS[1]) }], cars: many, pitch, speed,
  car: { boxes: [col(0, -.17, 0, W, .17, L)], doors: [], hx: W, hz: L, own: [[col(0, .62, .1, .5, .62, .92)], [col(0, .56, 0, .62, .56, .62)], [col(0, .56, 0, .62, .56, .62)], [col(0, CHEST.high / 2, CHEST.z, CHEST.hx, CHEST.high / 2, CHEST.hz)]] },
}, start);

/** what every car has: planks on two irons, four wheels, a hook at each end */
function frame(s: Shape, seed: number): void {
  for (let i = 0; i < 8; i++) { const z = -L + i * L / 4, k = .7 + luck(seed + i) * .5; s.box([-W, -.07, z + .008], [W, 0, z + L / 4 - .008], { ...WOOD, tint: [.95 * k, .68 * k, .46 * k] }, { bevel: .008 }); }
  for (const e of [-1, 1]) { s.box([e * .36 - .05, -.2, -L], [e * .36 + .05, -.07, L], BLACK); for (const z of [-.62, .62]) { s.tube([[e * .33, -.2, z], [e * .41, -.2, z]], .17, RUST, 14, true); s.tube([[e * .4, -.2, z], [e * .43, -.2, z]], .06, BLACK, 8, true); } s.box([-W, -.12, e * L - .04], [W, .02, e * L + .04], RUST, { bevel: .015 }); s.tube([[0, -.1, e * L], [0, -.12, e * (pitch / 2)]], .03, BLACK, 5, true); }
  for (const z of [-.62, .62]) s.tube([[-.4, -.2, z], [.4, -.2, z]], .03, BLACK, 6);
}
/** the engine: a lying boiler with brass bands, a chimney with a hat, a fire door behind, and a wheel to brake it */
function engine(): Shape {
  const s = new Shape(); frame(s, 1); s.tube([[0, .62, -.62], [0, .62, .92]], .42, BLACK, 18, true); for (const z of [-.5, .1, .7]) s.tube([[0, .62, z - .03], [0, .62, z + .03]], .44, OCHRE, 18); s.tube([[0, .62, .92], [0, .62, .97]], .3, RUST, 14, true); for (const z of [-.4, .66]) s.box([-.34, 0, z - .06], [.34, .4, z + .06], IRON);
  s.tube([[0, .96, .62], [0, 1.62, .62]], .1, BLACK, 12); s.tube([[0, 1.62, .62], [0, 1.78, .62]], .16, RUST, 12); s.tube([[0, 1.64, .62], [0, 1.7, .62]], .09, SKIN, 10, true); s.tube([[0, .98, .06], [0, 1.18, .06]], .15, OCHRE, 12, true); s.tube([[0, 1.18, .06], [0, 1.26, .06]], .08, OCHRE, 10, true);
  s.box([-.46, 0, -.98], [.46, 1.16, -.6], IRON, { bevel: .03 }); s.box([-.2, .34, -1], [.2, .64, -.975], HOT); for (const x of [-.24, .2]) s.box([x, .3, -1.02], [x + .04, .68, -.97], BLACK); s.box([-.24, .5, -1.015], [.24, .53, -.98], BLACK);
  s.tube([[.34, 1.16, -.8], [.34, 1.42, -.8]], .02, BLACK, 5); s.tube(Array.from({ length: 13 }, (_, i): V3 => [.34 + Math.cos(i / 12 * 6.2832) * .15, 1.42, -.8 + Math.sin(i / 12 * 6.2832) * .15]), .018, RUST, 5); return s;
}
/** a pot in its cradle, open above: a crust with red in its cracks, white where it has broken */
function pot(seed: number): Shape {
  const s = new Shape(), N = 18, at = (i: number, r: number, y: number): V3 => { const a = i / N * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; }; frame(s, seed);
  const side: readonly (readonly [number, number, Paint])[] = [[.3, .1, BLACK], [.5, .34, IRON], [.6, .8, IRON], [.62, 1.02, RUST], [.7, 1.04, RUST], [.7, 1.12, RUST], [.58, 1.12, RUST], [.56, .96, BLACK]]; for (let j = 0; j + 1 < side.length; j++) { const [r0, y0] = side[j]!, [r1, y1, paint] = side[j + 1]!; for (let i = 0; i < N; i++) s.quad(at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r1, y1), at(i, r1, y1), paint); }
  // what is in it: rings that lie a little askew, cooler at the rim
  const skin = (i: number, r: number): V3 => at(i, r, .98 + (luck(seed + (i % N) * 3 + r * 50) - .5) * .05); for (const [r0, r1] of [[.57, .4], [.4, .2]] as const) for (let i = 0; i < N; i++) { const k = luck(seed + i * 7 + r0 * 90); s.quad(skin(i, r0), skin(i + 1, r0), skin(i + 1, r1), skin(i, r1), k < .42 ? CRUST : k < .8 ? SKIN : HOT, { normal: [0, 1, 0] }); } for (let i = 0; i < N; i += 2) s.quad([0, .99, 0], skin(i, .2), skin(i + 1, .2), skin(i + 2, .2), i % 4 ? HOT : SKIN, { normal: [0, 1, 0] });
  // the cradle: a post on each side with the pin it tips on, and a wheel to tip it
  for (const e of [-1, 1]) { s.box([e * .7 - .04, 0, -.14], [e * .7 + .04, .84, .14], RUST, { bevel: .015 }); s.tube([[e * .58, .74, 0], [e * .78, .74, 0]], .06, BLACK, 8, true); } s.tube(Array.from({ length: 15 }, (_, i): V3 => [.8, .74 + Math.cos(i / 14 * 6.2832) * .2, Math.sin(i / 14 * 6.2832) * .2]), .02, OCHRE, 5); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; s.tube([[.8, .74 - Math.cos(a) * .2, -Math.sin(a) * .2], [.8, .74 + Math.cos(a) * .2, Math.sin(a) * .2]], .014, OCHRE, 4); }
  // a run down its side, where the last one was poured
  for (const [a, y] of [[2.2, .5], [2.45, .7], [-1, .62]] as const) s.tube([[Math.sin(a) * .71, 1.1, Math.cos(a) * .71], [Math.sin(a) * .64, .95, Math.cos(a) * .64], [Math.sin(a) * .6, y, Math.cos(a) * .6]], .03, SKIN, 5, true); return s;
}
/** the flat car: a tool chest at its back end, and a rail with chains to hold on to */
function flatCar(): Shape {
  const s = new Shape(), { z, hx, hz, high } = CHEST; frame(s, 5); s.box([-hx, 0, z - hz], [hx, high - .08, z + hz], WOOD, { bevel: .02 }); s.box([-hx - .03, high - .08, z - hz - .03], [hx + .03, high, z + hz + .03], IRON, { bevel: .02 }); for (const x of [-.3, .3]) s.box([x - .04, 0, z - hz - .015], [x + .04, high - .06, z + hz + .015], IRON); s.box([-.08, .56, z + hz], [.08, .72, z + hz + .05], OCHRE, { bevel: .01 });
  for (const x of [-.74, .74]) { s.tube([[x, 0, L - .08], [x, .78, L - .08]], .025, IRON, 6, true); } for (const y of [.42, .76]) s.tube([[-.74, y, L - .08], [0, y - .09, L - .08], [.74, y, L - .08]], .013, IRON, 4);
  s.tube([[.5, .02, .3], [.5, .08, .3]], .13, OCHRE, 12, true); s.tube([[-.6, .02, .1], [-.42, .03, .85]], .025, WOOD, 6, true); return s;
}
/** the light over its pots, from the ride's own place */
export function train(): { lamp: Lamp; movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; begin(game: Game): Extra } {
  let ride: Ride | null = null; const [x0, z0] = round(STOPS[0], RAILS.r), hangs: [number, number, number] = [x0, Y + 2.1, z0], lamp: Lamp = { at: hangs, colour: FIRE, power: 46, reach: 12, kind: 'lamp' };
  // (before the ride is there the cars stand where it begins)
  const rest = Array.from({ length: many }, (_, i) => { const deg = STOPS[0] + ((many - 1) / 2 - i) * pitch * PER, t = deg * Math.PI / 180; return { ...WHERE(deg), yaw: Math.atan2(-Math.sin(t), Math.cos(t)) }; }), at = (i: number) => (ride ? drawn(ride.cars[i]!, 1) : rest[i]!);
  return {
    lamp, movers: [engine(), pot(21), pot(48), flatCar()].map((shape, i) => ({ shape, at: (_: number, m: THREE.Matrix4): void => { const { x, y, z, yaw } = at(i); m.makeRotationY(yaw).setPosition(x, y, z); if (i === 1) { const q = at(2); hangs[0] = (x + q.x) / 2; hangs[1] = y + 1.75; hangs[2] = (z + q.z) / 2; } } })),
    begin(game) {
      const { fight, hero } = game, { phys } = fight, middle = (): number => { const a = own.cars[1]!.pose, b = own.cars[2]!.pose; return Math.atan2((a.z + b.z) / 2 - TOWER.z, (a.x + b.x) / 2 - TOWER.x) * 180 / Math.PI; };
      const waits = (): boolean => { if (own.to === null) return false; const deg = middle(), way = own.to === 1 ? 1 : -1; return (own.aboard === null && blocked(deg, way, hero.pos)) || fight.foes.some((f) => f.alive && blocked(deg, way, f.pos)); };
      const own: Ride = make(phys, hero.pos.z > TOWER.z ? 1 : 0, () => (waits() ? 0 : pace)); ride = own; game.rides.rides.push(own); let went = false;
      return {
        tick() { const goes = own.at === null, p = at(0), { x, z } = own.cars[many - 1]!.pose; RIDES.x = x; RIDES.z = z; if (goes !== went && Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z) < 40) game.sound(goes ? 'bell' : 'land_heavy', p); went = goes; },
        stop() { game.rides.rides.splice(game.rides.rides.indexOf(own), 1); for (const c of own.cars) { phys.platforms.delete(c.body); phys.world.removeRigidBody(c.body); } if (ride === own) ride = null; },
      };
    },
  };
}
