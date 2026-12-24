// What moves under the last roof. Two boards carry him up through a floor, four hang from rails and go from side to side between two galleries, two rams go from wall to wall, three belts run against
// him, and in the hall on top two more run round its master. All of it is rides (src/core/rides.ts), which stop before they crush anybody, and belts (src/move/catches.ts).
import type * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { BoxCol, Physics } from '../../core/physics';
import { Ride, drawn } from '../../core/rides';
import { Shape, type Paint } from '../../look/parts/shape';
import type { Belt } from '../../move/catches';
import { GOLD, RED } from '../quarter';
import { CHIEF, Hall } from './hall';
import { BELTS, BOARD, FLIGHTS, FLOORS, GALLERY, LIFTS, PLATES, RAMS, SHAFT, lane, x, z } from './where';

const IRON: Paint = { scan: 'metal-green', tint: [.34, .42, .4], wet: .5, grime: .8 }, PLANK: Paint = { scan: 'wood-planks', tint: [.86, .66, .44], wet: .2, grime: .5 }, RUBBER: Paint = { scan: 'metal-green', tint: [.12, .12, .12], wet: .3, grime: .8 };
/** the two belts in the hall on top, either side of its pillars */ export const RING = [{ c: 5.4, way: 1 }, { c: 13.1, way: -1 }] as const, RUN = { a0: 5.5, a1: 22, half: 1.2 } as const;
const flat = (a: number, y: number, c: number): { x: number; y: number; z: number } => ({ x: x(a), y, z: z(c) });
interface Goer { ride: Ride; /** s it stands at an end; none: it goes when he is on it */ stays?: number; t: number }
/** a board that goes between two places by itself */
function goes(phys: Physics, id: string, a: ReturnType<typeof flat>, b: ReturnType<typeof flat>, boxes: BoxCol[], hx: number, hz: number, speed: number, start = 0): Ride { return new Ride(phys, { id, kind: 'lift', corners: [a, b], stops: [{ id: 'a', at: a }, { id: 'b', at: b }], yaw: 0, speed, car: { boxes, doors: [], hx, hz } }, start); }
const board = (h: number): BoxCol[] => [{ x: 0, y: -.1, z: 0, hx: h, hy: .1, hz: h }];
export interface Machines { lifts: Ride[]; plates: Ride[]; rams: Ride[]; goers: Goer[]; belts: Belt[]; gates: BoxCol[] }
export const machines = (phys: Physics, high = false): Machines => {
  const lifts = LIFTS.map((l) => goes(phys, `last-roof ${l.id}`, flat(l.a, l.low + .06, l.c), flat(l.a, l.high, l.c), board(BOARD), BOARD, BOARD, 4.5, high ? 1 : 0));
  const plates = PLATES.a.map((a, i) => goes(phys, `last-roof plate ${i}`, flat(a, GALLERY.y, PLATES.c[0]), flat(a, GALLERY.y, PLATES.c[1]), board(PLATES.half), PLATES.half, PLATES.half, PLATES.pace));
  const rams = RAMS.a.map((a, i) => goes(phys, `last-roof ram ${i}`, flat(a, FLOORS[6] + .02, RAMS.c[0]), flat(a, FLOORS[6] + .02, RAMS.c[1]), [{ x: 0, y: RAMS.high / 2, z: 0, hx: RAMS.hx, hy: RAMS.high / 2, hz: RAMS.hz }], RAMS.hx, RAMS.hz, RAMS.pace, i % 2));
  const belts: Belt[] = [...BELTS.lanes.map((c, i): Belt => ({ id: `last-roof ${i}`, a: flat(BELTS.a0, FLOORS[2] + .03, c), b: flat(BELTS.a1, FLOORS[2] + .03, c), half: BELTS.half, speed: BELTS.pace })), ...RING.map(({ c, way }, i): Belt => ({ id: `last-roof hall ${i}`, a: flat(way > 0 ? RUN.a0 : RUN.a1, FLOORS[8] + .03, c), b: flat(way > 0 ? RUN.a1 : RUN.a0, FLOORS[8] + .03, c), half: RUN.half, speed: 0 }))];
  return { lifts, plates, rams, goers: [...lifts.map((ride) => ({ ride, t: 0 })), ...plates.map((ride, i) => ({ ride, stays: 2, t: -i * .8 })), ...rams.map((ride, i) => ({ ride, stays: 1.5, t: i * .7 }))], belts, gates: LIFTS.map((l) => ({ ...flat(l.a + l.off * SHAFT, l.high + 1.2, l.c), hx: .04, hy: 1.2, hz: SHAFT })) };
};
/** Sends on what goes by itself, and fetches a board for whoever waits at it, above or below. `p`: his feet */
export function runs(m: Machines, p: { x: number; y: number; z: number }, dt: number): void {
  for (const g of m.goers) {
    const { ride } = g; if (ride.at === null) { g.t = 0; continue; } // (the boards start one after the other, and so stay a wave: from each one gets to the next)
    if (g.stays !== undefined) { if ((g.t += dt) >= g.stays) ride.send(ride.at ? 'a' : 'b'); continue; }
    if (ride.aboard !== null) continue; const n = ride.spec.stops.findIndex(({ at }) => Math.abs(p.y - at.y) < 1.2 && Math.hypot(p.x - at.x, p.z - at.z) < 4.6); if (n >= 0 && n !== ride.at && Math.hypot(p.x - ride.spec.stops[0]!.at.x, p.z - ride.spec.stops[0]!.at.z) > (n ? 0 : BOARD + .7)) ride.send(ride.spec.stops[n]!.id);
  }
}

const slats = (a0: number, a1: number, half: number, cs: readonly number[]): Shape => { const s = new Shape(); for (const c of cs) { s.box([x(a0), 0, z(c - half)], [x(a1), .02, z(c + half)], RUBBER, { skip: 'y' }); } return s; };
const ribs = (a0: number, a1: number, half: number, cs: readonly number[]): Shape => { const s = new Shape(), n = Math.floor((a1 - a0) / .8); for (const c of cs) for (let k = 0; k < n; k++) s.box([x(a0 + k * .8), .02, z(c - half + .1)], [x(a0 + k * .8 + .12), .05, z(c + half - .1)], GOLD, { skip: 'y' }); return s; };
const plate = (h: number, up: number): Shape => { const s = new Shape(); s.box([-h, -.12, -h], [h, 0, h], PLANK, { bevel: .01 }); s.box([-h - .04, -.22, -h - .04], [h + .04, -.12, h + .04], IRON); for (const a of [-h, h]) for (const c of [-h, h]) s.tube([[a, -.1, c], [a * .15, up, c * .15]], .025, IRON, 5); s.tube([[0, up - .1, 0], [0, up + .3, 0]], .12, GOLD, 8, true); return s; };
const ram = (): Shape => { const s = new Shape(), { hx, high, hz } = RAMS; s.box([-hx, .02, -hz], [hx, high, hz], { ...RED, grime: .8 }, { bevel: .05 }); for (const y of [.3, high - .4]) s.box([-hx - .04, y, -hz - .04], [hx + .04, y + .14, hz + .04], GOLD); s.tube([[0, high * .5, -hz], [0, high * .5, hz]], .3, IRON, 12); return s; };
const wheel = (r: number): Shape => { const s = new Shape(), N = 28; s.tube(Array.from({ length: N + 1 }, (_, i) => [0, Math.cos(i / N * 6.2832) * r, Math.sin(i / N * 6.2832) * r] as [number, number, number]), .2, IRON, 8); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.2832; s.tube([[0, 0, 0], [0, Math.cos(t) * r, Math.sin(t) * r]], .1, RED, 6); } s.tube([[-.3, 0, 0], [.3, 0, 0]], .42, GOLD, 16, true); return s; };
const gate = (long: number, over: 'a' | 'c'): Shape => { const s = new Shape(), at = (k: number, y: number): [number, number, number] => (over === 'a' ? [k, y, 0] : [0, y, k]); for (const y of [.1, 1.1, 2.1]) s.tube([at(-long, y), at(long, y)], .035, GOLD, 6); for (let k = 0; k <= 6; k++) s.tube([at(-long + k * long / 3, .1), at(-long + k * long / 3, 2.1)], .025, IRON, 5); return s; };
/** the gate at the foot of the last stair: shut as long as the master of the hall stands */
const [l0, l1] = lane(FLIGHTS.at(-1)!); export const LAST: BoxCol = { ...flat(FLIGHTS.at(-1)!.a + .15, FLOORS[8] + 1.6, (l0 + l1) / 2), hx: .06, hy: 1.6, hz: (l1 - l0) / 2 };

export function moving(): { movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; begin(game: Game): Extra } {
  let m: Machines | null = null, hall: Hall | null = null, belt = 0, round = 0; const ends = (r: Ride | undefined, or: { x: number; y: number; z: number }) => (r ? drawn(r.cars[0]!, 1) : or), put = (p: { x: number; y: number; z: number }, q: THREE.Matrix4): void => { q.makeTranslation(p.x, p.y, p.z); };
  const mod = (v: number): number => ((v % .8) + .8) % .8;
  return {
    movers: [
      ...LIFTS.map((l, i) => ({ shape: plate(BOARD, 3.4), at: (_: number, q: THREE.Matrix4) => { put(ends(m?.lifts[i], flat(l.a, l.low, l.c)), q); } })), ...PLATES.a.map((a, i) => ({ shape: plate(PLATES.half, 5.4), at: (_: number, q: THREE.Matrix4) => { put(ends(m?.plates[i], flat(a, GALLERY.y, PLATES.c[0])), q); } })),
      ...RAMS.a.map((a, i) => ({ shape: ram(), at: (_: number, q: THREE.Matrix4) => { put(ends(m?.rams[i], flat(a, FLOORS[6], RAMS.c[0])), q); } })),
      { shape: slats(BELTS.a0, BELTS.a1, BELTS.half, BELTS.lanes), at: (_, q) => { q.makeTranslation(0, FLOORS[2] + .01, 0); } }, { shape: ribs(BELTS.a0, BELTS.a1, BELTS.half, BELTS.lanes), at: (_, q) => { q.makeTranslation(mod(belt), FLOORS[2] + .01, 0); } },
      { shape: slats(RUN.a0, RUN.a1, RUN.half, RING.map(({ c }) => c)), at: (_, q) => { q.makeTranslation(0, FLOORS[8] + .01, 0); } }, ...RING.map(({ c, way }) => ({ shape: ribs(RUN.a0, RUN.a1, RUN.half, [c]), at: (_: number, q: THREE.Matrix4) => { q.makeTranslation(mod(round * way), FLOORS[8] + .01, 0); } })),
      ...([[26.4, 0, 3], [.7, 2, 3.4], [26.4, 4, 2.6], [.7, 6, 3], [26.4, 8, 3.4]] as const).map(([a, i, r], k) => ({ shape: wheel(r), at: (_: number, q: THREE.Matrix4) => { q.makeRotationX((k % 2 ? -1 : 1) * (belt * .3 + (i === 8 ? round * .4 : 0))).setPosition(x(a), FLOORS[i] + r + .5, z(i === 4 ? 9.25 : 9.25)); } })),
      ...LIFTS.map((l, i) => ({ shape: gate(SHAFT, 'c'), at: (_: number, q: THREE.Matrix4) => { put(flat(l.a + l.off * SHAFT, l.high + (m?.lifts[i]?.at === 1 ? 2.3 : 0), l.c), q); } })), { shape: gate((l1 - l0) / 2, 'c'), at: (_, q) => { q.makeTranslation(LAST.x, FLOORS[8] + (hall?.open ? 2.6 : 0), LAST.z); } },
    ],
    begin(game) {
      const { phys } = game.fight, { pos } = game.hero, own = (m = machines(phys, pos.y > FLOORS[7] - 1)), rides = [...own.lifts, ...own.plates, ...own.rams], all = game.hero.catches.belts as Belt[]; game.rides.rides.push(...rides); all.push(...own.belts);
      const gates = own.gates.map((g) => phys.addStatic([g])), last = phys.addStatic([{ ...LAST }]), h = (hall = new Hall(game)); let was: (number | null)[] = own.rams.map((r) => r.at), open = false;
      return {
        tick(dt) {
          runs(own, game.hero.pos, dt); gates.forEach((b, i) => { b.collider(0).setEnabled(own.lifts[i]!.at !== 1); }); h.tick(dt); for (const b of own.belts.slice(BELTS.lanes.length)) b.speed = h.pace;
          own.rams.forEach((r, i) => { if (was[i] !== null && r.at === null && Math.abs(game.hero.pos.y - FLOORS[6]) < 4) game.sound('step_metal', r.cars[0]!.pose); }); was = own.rams.map((r) => r.at);
          if (h.open !== open) { open = h.open; last.collider(0).setEnabled(!open); if (open) game.sound('lever', LAST); }
        },
        draw(dt) { belt += dt * BELTS.pace; round += dt * h.pace; },
        stop() { h.stop(); for (const b of own.belts) all.splice(all.indexOf(b), 1); for (const r of rides) { game.rides.rides.splice(game.rides.rides.indexOf(r), 1); for (const c of r.cars) { phys.platforms.delete(c.body); phys.world.removeRigidBody(c.body); } } for (const b of [...gates, last]) phys.world.removeRigidBody(b); if (m === own) { m = null; hall = null; } },
      };
    },
  };
}
export { CHIEF };
