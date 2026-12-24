// The carousel: a deck of eight plates that is ground which moves (core/rides.ts, a train that runs in a ring), a striped roof with bulbs, mirrors round its middle, and eight animals that go up and
// down on their poles. It goes three times round, stands while the bell rings, and goes again, with him or without.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { BoxCol, Physics } from '../../core/physics';
import { Ride, drawn } from '../../core/rides';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { cut, round as disc } from '../shadow-yard/puppets';
import { BEASTS, knob } from './animals';
import { MusicBox } from './music';
import { HALF, ROUND, Y } from './where';

const { x: CX, z: CZ, ring, plates: N, from, to, beast, deck, eave, low, high, hub } = ROUND, TAU = Math.PI * 2, STEP = TAU / N;
/** m/s on the ring, and how long it takes to come to that (s) */ const PACE = 1.5, WINDS = 5, /** how often round at one go */ ROUNDS = 3;
const RED: Paint = { scan: 'plain', tint: [.62, .035, .02], wet: .6, grime: .15 }, CREAM: Paint = { scan: 'plain', tint: [.84, .7, .46], wet: .5, grime: .15 }, GILT: Paint = { scan: 'plain', tint: [.72, .43, .09], metal: .75, wet: .7 }, BRASS: Paint = { scan: 'plain', tint: [.78, .5, .14], metal: .9, wet: .8 }, TEAL: Paint = { scan: 'plain', tint: [.02, .22, .22], wet: .6, grime: .15 }, NIGHT: Paint = { scan: 'plain', tint: [.012, .035, .12], wet: .7 }, DUSK: Paint = { scan: 'plain', tint: [.3, .045, .03], wet: .7 };
const PLANK = (t: number): Paint => ({ scan: 'wood-planks', tint: [1.05 * t, .74 * t, .48 * t], grime: .35, wet: .5 });
/** round the middle: 0 is +z, as a ride's yaw is */ const at = (r: number, a: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
/** one of the drum's pictures: mountains, a moon or a sun over them, clouds, and water. No two beside each other are the same */
function picture(s: Shape, a: number, i: number): void {
  const w = hub * Math.sin(TAU / 24) - .05, back = hub * Math.cos(TAU / 24) + .006, k = (n: number): number => ((i * 5 + n * 7) % 11) / 11, pale: Paint = i % 2 ? { scan: 'plain', tint: [.05, .2, .3], wet: .6 } : { scan: 'plain', tint: [.62, .16, .04], wet: .6 }, near: Paint = i % 2 ? { scan: 'plain', tint: [.02, .3, .24], wet: .6 } : { scan: 'plain', tint: [.1, .02, .03], wet: .6 };
  s.at([Math.sin(a) * back, 0, Math.cos(a) * back], a * 180 / Math.PI, () => {
    const u = (k(1) - .5) * w; cut(s, disc(u, 2.36 + .12 * k(2), .13, 18), i % 2 ? CREAM : GILT, [], .002); for (const [x, y, l] of [[-.12 + .2 * k(3), 2.12, .2], [.08 - .2 * k(4), 2.54, .15]] as const) cut(s, [[x - l, y], [x - l * .5, y + .035], [x, y + .05], [x + l * .6, y + .03], [x + l, y], [x + l * .4, y - .02], [x - l * .4, y - .018]], CREAM, [], .004);
    const hill = (base: number, high: number, n: number, off: number): (readonly [number, number])[] => [[-w, base], [w, base], ...Array.from({ length: n + 1 }, (_, j): readonly [number, number] => { const t = 1 - j / n; return [-w + 2 * w * t, base + .06 + high * (j % 2 ? .55 + .45 * k(j + off) : .12 + .2 * k(j + off + 3))]; })];
    cut(s, hill(1.32, .72, 6, 1), pale, [], .006); cut(s, hill(1.22, .42, 5, 5), near, [], .009); for (let j = 0; j < 4; j++) cut(s, [[-w, 1.03 + j * .055], [w, 1.03 + j * .055], [w, 1.06 + j * .055], [w * .3, 1.075 + j * .055], [-w * .4, 1.052 + j * .055]], j % 2 ? CREAM : GILT, [], .008);
  });
}
/** what turns, about the middle of the carousel, with the paving at 0 */
export function turning(): Shape {
  const s = new Shape(), far = to / Math.cos(STEP / 2);
  for (let i = 0; i < N; i++) { // the deck, a plate for each animal: boards across it, a brass edge, and a painted board down to the ground
    const a = i * STEP; s.at([0, 0, 0], a * 180 / Math.PI, () => {
      const B = 9; for (let k = 0; k < B; k++) { const z0 = from + (to - from) * k / B, z1 = from + (to - from) * (k + 1) / B - .008, w = Math.tan(STEP / 2); s.quad([-z1 * w, deck, z1], [z1 * w, deck, z1], [z0 * w, deck, z0], [-z0 * w, deck, z0], PLANK(.7 + .5 * ((k * 7 + i * 3) % 5) / 5), { uv: [[-z1 * w, z1], [z1 * w, z1], [z0 * w, z0], [-z0 * w, z0]] }); }
      const w = HALF; s.quad([-w, .03, to], [w, .03, to], [w, deck, to], [-w, deck, to], i % 2 ? RED : TEAL); s.tube([[-w, deck, to], [w, deck, to]], .028, BRASS, 7); s.tube([[-w, .04, to], [w, .04, to]], .016, GILT, 5); for (let k = 0; k < 6; k++) { const x = -w + (k + .5) * 2 * w / 6; s.box([x - .05, .09, to], [x + .05, .17, to + .012], GILT); }
    });
    s.tube([at(far - .22, a + STEP / 2, deck), at(far - .22, a + STEP / 2, low + .2)], .035, BRASS, 8); for (const y of [deck + .05, 1.3, low - .1]) s.tube([at(far - .22, a + STEP / 2, y), at(far - .22, a + STEP / 2, y + .08)], .06, GILT, 8);
  }
  // the drum in the middle: a painted picture on every side in gilt frames, and panels under them
  const M = 12, q = TAU / M; for (let i = 0; i < M; i++) { const a = i * q, b = a + q, p = (y: number, k: number, r: number = hub): V3 => at(r, a + (b - a) * k, y); s.quad(p(deck, 0), p(deck, 1), p(1, 1), p(1, 0), i % 2 ? RED : TEAL); s.quad(p(1, 0), p(1, 1), p(2.75, 1), p(2.75, 0), i % 2 ? NIGHT : DUSK); picture(s, a + q / 2, i); s.quad(p(2.75, 0), p(2.75, 1), p(low + .5, 1), p(low + .5, 0), i % 2 ? CREAM : RED); s.tube([p(deck, 0, hub + .02), p(low + .5, 0, hub + .02)], .035, GILT, 6); for (const y of [1, 2.75]) s.tube([p(y, 0, hub + .02), p(y, 1, hub + .02)], .03, GILT, 6); for (const y of [1.25, 1.65, 2.05, 2.45]) knob(s, p(y, 0, hub + .07), .035); }
  // the roof: stripes up to the mast, a scalloped edge outside and a painted ceiling, with bulbs on every rib and all along the edge
  const S = 32, e = TAU / S; for (let i = 0; i < S; i++) {
    const a = i * e, b = a + e, paint = i % 2 ? RED : CREAM, sag = (k: number): number => low + .42 + (high - low - .42) * Math.pow(k, 1.35), R = 5, rim = (y: number, t: number, r: number = eave): V3 => at(r, a + e * t, y);
    for (let k = 0; k < R; k++) { const r0 = eave * (1 - k / R) + .16 * k / R, r1 = eave * (1 - (k + 1) / R) + .16 * (k + 1) / R, y0 = sag(k / R), y1 = sag((k + 1) / R); s.quad(at(r0, a, y0), at(r0, b, y0), at(r1, b, y1), at(r1, a, y1), paint); }
    s.quad(at(hub, a, low + .5), at(hub, b, low + .5), rim(low + .4, 1), rim(low + .4, 0), i % 2 ? CREAM : TEAL);
    s.quad(rim(low + .02, 0, eave + .01), rim(low + .02, 1, eave + .01), rim(low + .44, 1, eave + .01), rim(low + .44, 0, eave + .01), i % 2 ? CREAM : RED); s.quad(rim(low + .02, 1, eave - .02), rim(low + .02, 0, eave - .02), rim(low + .44, 0, eave - .02), rim(low + .44, 1, eave - .02), i % 2 ? CREAM : RED);
    for (let k = 0; k < 5; k++) { const y = (t: number): number => low + .02 - .16 * Math.sin(t * Math.PI), A = rim(low + .02, k / 5), B = rim(low + .02, (k + 1) / 5), C = rim(y((k + 1) / 5), (k + 1) / 5), D = rim(y(k / 5), k / 5); s.quad(D, C, B, A, i % 2 ? CREAM : RED); s.quad(C, D, A, B, i % 2 ? CREAM : RED); }
    s.tube([rim(low + .45, 0), rim(low + .45, 1)], .035, GILT, 6); s.tube([rim(low + .03, 0), rim(low + .03, 1)], .018, GILT, 5); knob(s, rim(low + .24, .5, eave + .05), .05, i % 2 ? .85 : .6);
  }
  for (let i = 0; i < N * 2; i++) { const a = (i + .5) * STEP / 2; s.tube([at(eave, a, low + .46), at(eave * .5, a, low + .46 + (high - low - .42) * Math.pow(.5, 1.35) + .02), at(.2, a, high + .02)], .022, GILT, 5); for (const r of [2.4, 3.3, 4.2, 5]) if (i % 2) knob(s, at(r, a, low + .36), .045); }
  for (const [y, r] of [[high, .2], [high + .14, .13], [high + .3, .17], [high + .46, .08]] as const) s.tube([[0, y, 0], [0, y + .13, 0]], r, GILT, 12, true); s.tube([[0, high + .5, 0], [0, high + 1.1, 0]], .02, BRASS, 6);
  return s;
}
const col = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
/** (the ring is told three times over, so that one go is three rounds) */
const LINE = Array.from({ length: 12 * ROUNDS }, (_, i) => { const a = i * TAU / 12, r = ring / Math.cos(Math.PI / 12); return { x: CX + Math.sin(a) * r, y: Y + deck, z: CZ + Math.cos(a) * r }; });
/** where a plate's own middle is, off the carousel's */ const PLATE = ring * Math.cos(HALF * .7 / ring), WIDE = (to - from) / 2, OUT = PLATE - (from + WIDE);
export const make = (phys: Physics, speed: () => number = () => PACE): Ride => new Ride(phys, {
  id: 'carousel-yard', kind: 'rail', loop: true, radius: ring, corners: LINE, stops: [{ id: 'bell', at: { x: CX, y: Y + deck, z: CZ + ring } }], cars: N, pitch: TAU * ring / N, speed,
  // (its left is the middle of the carousel: the animals stand further out)
  car: { boxes: [col(OUT, -deck / 2 + .02, 0, WIDE, deck / 2 - .02, HALF), col(PLATE - beast, .62, 0, .24, .62, .62)], doors: [], hx: WIDE, hz: HALF },
});
/** how far round it is: the first plate's place, 0 in the south */
const turned = (ride: Ride): number => drawn(ride.cars[0]!, 1).yaw - Math.PI / 2;
const drawnBy = (of: (s: Shape) => void): Shape => { const s = new Shape(); of(s); return s; };
export function carousel(): { movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; begin(game: Game): Extra } {
  let ride: Ride | null = null; const rest = STEP * 3.5, now = (): number => (ride ? turned(ride) : rest), hop = new THREE.Matrix4(), way = new THREE.Matrix4();
  return {
    movers: [
      { shape: turning(), at: (_, m) => { m.makeTranslation(CX, Y, CZ).multiply(way.makeRotationY(now())); } },
      ...BEASTS.map((of, i) => ({ shape: drawnBy(of), at: (_: number, m: THREE.Matrix4) => { const a = now() - i * STEP; m.makeTranslation(CX, Y, CZ).multiply(way.makeRotationY(a)).multiply(hop.makeTranslation(0, deck + .1 + .16 * Math.sin(a * 5 + i * 2.4), beast)).multiply(way.makeRotationY(Math.PI / 2)); } })),
    ],
    begin(game) {
      const { phys } = game.fight; let went = 0, last = 0, goes = 0; const own: Ride = make(phys, () => PACE * Math.min(1, .12 + went / WINDS)), box = new MusicBox({ x: CX, y: Y + 2.6, z: CZ }); ride = own; last = turned(own); game.rides.rides.push(own);
      return {
        tick(dt) { const off = own.at === null; if (off && !went) game.sound('lever', { x: CX, y: Y + 1, z: CZ }); went = off ? went + dt : 0; },
        draw(dt) { const a = turned(own), by = Math.abs(Math.atan2(Math.sin(a - last), Math.cos(a - last))) / Math.max(dt, 1e-3) / (PACE / ring); last = a; goes += (Math.min(1.1, by) - goes) * Math.min(1, dt * 4); box.plays(dt, goes, game.hero.pos); },
        stop() { box.stop(); game.rides.rides.splice(game.rides.rides.indexOf(own), 1); for (const c of own.cars) { phys.platforms.delete(c.body); phys.world.removeRigidBody(c.body); } if (ride === own) ride = null; },
      };
    },
  };
}
