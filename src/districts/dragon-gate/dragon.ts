// The dragon after which gate and square are named: 20 m of lit paper that nine people carry on poles, after a pearl. It rests on the terrace behind the temple; then the drum begins, and it goes once
// round the whole square, over everybody's head: up beside the opening, across the big floor before the gate, down the other side and home. Its way is a ring, so nobody of them ever comes into being
// before his eyes or goes. Nothing of it is solid. Whoever stands in its way is bowed to, and then it goes on. While there is a film, a talk or a fight
// it doesn't set off; and if one begins on its way, it stands still and the drums are silent until that is over. A mission's film finds it at
// home: it goes there behind the film's first cut.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { Bend } from '../../crowd/poses';
import type { Live } from '../../crowd/view';
import type { Shape } from '../../look/parts/shape';
import { HERE } from '../../sound/city';
import { PAGE } from '../../sound/page';
import type { RGB } from '../../town/clothes';
import type { Doll } from '../../town/jobs';
import { gateAt } from '../../zone/neighbourhood/dragon-gate/day';
import { brings, street } from '../../zone/people';
import { Drums } from './dragon-drums';
import { atOnce, between } from '../../core/breath';
import { drawing, noted, PIECE, RIB, RIBS } from './dragon-look';
import { FLOOR } from './plan';

/** the ring, x and z, from where its head rests */
const KNOTS: readonly (readonly [number, number])[] = [[-8.4, 146.5], [-11.1, 145.3], [-12.1, 142], [-12, 134], [-11.8, 126], [-11.6, 115], [-11.5, 104.4], [-10.9, 100.7], [-8.2, 98.95], [-2, 98.9], [4.4, 98.85], [8.7, 98.74], [10.8, 99.8], [11.7, 102.4], [13, 105.6], [13.2, 115], [13.2, 126], [13.6, 134], [13.7, 142], [12.8, 145.3], [10.2, 146.5], [1, 146.6]];
const curve = new THREE.CatmullRomCurve3(KNOTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
const STEPS = 900, POINTS = curve.getSpacedPoints(STEPS); /** m once round */ export const LONG = curve.getLength();
/** the point of the ring so many metres on */
export function onRing(s: number): { x: number; z: number } { const k = ((s / LONG % 1) + 1) % 1 * STEPS, i = Math.floor(k), a = POINTS[i % STEPS]!, b = POINTS[(i + 1) % STEPS]!, f = k - i; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }; }
const heads = (s: number): number => { const a = onRing(s + .5), b = onRing(s - .5); return Math.atan2(a.x - b.x, a.z - b.z); };

/** m/s; s at rest, and to lift it; and so long it waits for whoever stands in its way before it goes on past them */
export const PACE = { goes: 1.02, rests: 48, lifts: 3, waits: 5, /** the first time it comes at a trot, as far as the big floor (m), so that whoever has just come sees it within half a minute */ trots: 1.9, first: 46 } as const;
/** s from one setting off to the next */ export const ALL = PACE.rests + PACE.lifts * 2 + LONG / PACE.goes;
/** where its head is on the ring, and how high it is lifted, 0 to 1 */
export function stage(t: number): { s: number; up: number; goes: boolean; round: number } {
  const { goes, rests, lifts } = PACE, walks = LONG / goes, round = Math.floor(t / ALL); let u = t - round * ALL;
  if (u < rests) return { s: 0, up: 0, goes: false, round }; u -= rests; if (u < lifts) return { s: 0, up: u / lifts, goes: false, round }; u -= lifts;
  return u < walks ? { s: u * goes, up: 1, goes: true, round } : { s: LONG, up: 1 - (u - walks) / lifts, goes: false, round };
}
/** how high its middle is, so many metres behind the head, `t` seconds into the dance: a wave that runs from the head to the tail, and a neck that rises */
export function high(back: number, t: number, up: number): number { const neck = Math.max(0, 1 - back / 2.4); return 2.3 + .25 * up + neck * neck * (.2 + .22 * up) + Math.sin(back * .95 - t * 2.5) * (.04 + .3 * up); }

/** m it is lifted higher over the terrace behind the temple, where the way from the south comes in under it: there 3.2 m are free under its belly, at rest and in the dance. Out on the square it dances low over the heads */ export const RISE = 1.5;
export const rises = (z: number): number => { const k = clamp((z - 131) / 12, 0, 1); return RISE * k * k * (3 - 2 * k); };
/** m from a pole's top to its foot, as it is drawn */ const POLE = 1.9;

const p = new THREE.Vector3(), out = new THREE.Vector3();
export const both = (d: Doll, l: V, r: V): void => { const k = (d.rig.m.H + d.rig.m.sole) / 1.7; d.reach('armL', 'foreL', 'handL', p.set(l[0] * k, l[1] * k, l[2] * k), out.set(.6, -1, -.2)); d.reach('armR', 'foreR', 'handR', p.set(r[0] * k, r[1] * k, r[2] * k), out.set(-.6, -1, -.2)); };
type V = readonly [number, number, number];
const CRIMSON: RGB = [.5, .045, .03], GOLD: RGB = [.62, .36, .07], DARK: RGB = [.05, .035, .035];
interface One { a: Live; /** m behind the head; less than 0: before it */ back: number; aside: number; /** m he steps aside now */ step: number; /** m its pole is higher than usual */ lift: number }
const VOICES = ['tiles', 'porter', 'skewer', 'shop', 'bun'] as const;
/** m he steps aside for whoever stands on the ring there, `on` m before him and `off` m to his left: past them, never through them. Once he has begun (`was`) he keeps to that side */
export const steps = (on: number, off: number, was = 0): number => { const way = Math.abs(was) > .03 ? Math.sign(was) : off > 0 ? -1 : 1; return Math.abs(on) > 1.5 || Math.abs(off) > .8 ? 0 : way * Math.max(0, .85 + way * off) * Math.min(1, 1.6 * (1 - (on / 1.5) ** 2)); };
/** m in front of him he holds the pole */ const HOLDS = .3;
function one(n: number, back: number, aside: number, coat: RGB, pose: (o: One) => Bend): One {
  const o: One = { back, aside, step: 0, lift: 0, a: { who: { id: `dragon-gate/dragon/${n}`, role: 'watcher', voice: VOICES[n % 5]!, seed: 9100 + n * 41, pace: 0, stops: [], walks: [] }, pos: { x: 0, y: FLOOR + .03, z: 0 }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null, pose: null, holds: [], wears: { coat, trim: coat === GOLD ? CRIMSON : GOLD, legs: coat === GOLD ? CRIMSON : DARK }, tall: 1 } };
  o.a.pose = pose(o); return o;
}
const BEARS = (o: One): Bend => (d) => { const h = clamp(o.lift, -.3, .34); both(d, [.05, 1.34 + h, HOLDS], [-.05, .98 + h, HOLDS]); };
const BEATS = (o: One): Bend => (d, t) => { const q = o.back > -9 ? t * 8.2 : 0, l = Math.max(0, Math.sin(q)) ** 2, r = Math.max(0, -Math.sin(q)) ** 2; both(d, [.13, 1.12 + l * .2, .34], [-.13, 1.12 + r * .2, .34]); };
const CLAPS: (o: One) => Bend = () => (d, t) => { const w = .06 + .15 * (.5 + .5 * Math.sin(t * 8.2)); both(d, [w, 1.22, .36], [-w, 1.22, .36]); };

export class Dragon implements Extra {
  private readonly gone: () => void; private readonly drums = new Drums(); private readonly head: { pos: Vec; vel: Vec } = { pos: { x: 0, y: FLOOR, z: 0 }, vel: { x: 0, y: 0, z: 0 } };
  /** (it is ready to go when he comes) */ private t: number = PACE.rests - .02; private stood = 0; private past = 0; private ran = false; private seen = -1;
  constructor(private readonly game: Game, private readonly at: Moves) {
    this.at.puts(this.t, 0, 0); const live = this.at.all.map((o) => o.a), box = { min: { x: -16, y: FLOOR - 1, z: 96 }, max: { x: 17, y: FLOOR + 4, z: 151 } };
    this.gone = brings(game.scene, { on: 'dragon-gate', box, wakes: 45, mute: true, now: () => live });
  }
  /** he stands before one of them, or before the head */
  private get stands(): boolean { const h = this.game.hero.pos, { s } = stage(this.t); if (Math.abs(h.y - FLOOR) > 1.6) return false; return [-3.4, -2.2, -.9].some((b) => { const q = onRing(s - b); return Math.hypot(h.x - q.x, h.z - q.z) < .8; }); }
  /** a film, a talk, a mission's beat, or a fight on the square: that comes first */
  private get story(): boolean { const { light, line, fight, hero } = this.game; return !!light.film || line !== null || !hero.roams || fight.foes.some((f) => f.alive && f.awake && !f.yielded && Math.abs(f.pos.y - FLOOR) < 4 && Math.hypot(f.pos.x - 1, f.pos.z - 118) < 42); }
  tick(dt: number): void {
    const { pos } = this.game.hero; if (Math.hypot(pos.x - 1, (pos.y - FLOOR) * 1.5, pos.z - 122) > 85) { this.frees(); return; }
    const { goes, round, s, up } = stage(this.t), story = this.story; if (up > 0 && !this.game.hero.roams && this.game.light.film) { this.t = (round + 1) * ALL; this.at.puts(this.t, 0, 0); this.frees(); return; } this.past = Math.max(0, this.past - dt); const before = goes && !story && this.past <= 0 && this.stands; this.stood = before ? this.stood + dt : 0; if (this.stood > PACE.waits) { this.past = 9; this.stood = 0; }
    /* (at rest its time goes on, but not over the edge at which it sets off) */ const sets = up === 0 && this.t % ALL + dt >= PACE.rests && this.t % ALL < PACE.rests, halts = (goes && this.stood > 0) || (story && (up > 0 || sets)), trots = !round && goes && s < PACE.first;
    const day = gateAt(this.game.scene);
    const cart = day?.canCarry ? day.cartAt : null;
    if (!halts) this.t += dt * (trots ? PACE.trots / PACE.goes : 1);
    this.at.puts(this.t, dt, this.stood > 0 ? 1 : 0, halts, Math.abs(pos.y - FLOOR) < 1.6 ? pos : null, (this.game.camera as THREE.Camera | undefined)?.position ?? null, cart); Object.assign(this.head.pos, this.at.all[0]!.a.pos); Object.assign(this.head.vel, this.at.all[0]!.a.vel);
    if (day) {
      // A film can send a dancer home early. Only the unbroken final step unlocks the spare head.
      if (goes && !stage(this.t).goes) day.afterDance();
      day.crowded = goes && this.at.all.some(({ a }) => a.pos.z < 101 && Math.abs(a.pos.x + 6) < 2.6);
    }
    if (goes && !halts) { if (!street.runs) { street.runs = this.head; this.ran = true; } if (this.seen !== round) { this.seen = round; street.turns?.(this.head.pos, 9); } } else this.frees();
  }
  private frees(): void { if (this.ran && street.runs === this.head) street.runs = null; this.ran = false; }
  draw(): void { const h = this.game.hero.pos, b = this.at.drummer, d = Math.hypot(h.x - b.x, (h.y - b.y) * 1.6, h.z - b.z), to = PAGE.audio?.into('ambience'); if (to) this.drums.plays(to.ctx, to.to, stage(this.t).up > .3 && !this.story, HERE.low ? d + 16 : d); }
  stop(): void { const day = gateAt(this.game.scene); if (day) day.crowded = false; this.frees(); this.gone(); this.drums.stop(); }
}

/** m between the lens and the body of one of its pieces: nearer than that it isn't drawn, and over the next hand's breadths it comes back. (He stood by the card tables, and it went through the picture for seconds as bands of orange) */ export const CLEAR = 1.2; const BACK = .4;
/** m from a piece's middle to its farthest point, by `PIECE`: head, jaw, tail, pearl, drum, brasses; and one of its body */ const FAR = [1.1, .85, 1, .42, .32, .16, .16] as const, FAR_RIB = .62;
const bearers = (few: boolean): number => (few ? 5 : 9);
/** All that moves of it: its people, its pieces, and where its two lights are */
export class Moves {
  readonly all: readonly One[]; readonly lights: readonly [Vec, Vec] = [{ x: 0, y: FLOOR + 2, z: 0 }, { x: 0, y: FLOOR + 2, z: 0 }]; readonly movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[];
  private readonly poles: readonly One[]; private readonly m: THREE.Matrix4[]; private bow = 0; private danced = 0;
  private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(0, 0, 0, 'YXZ'); private readonly v = new THREE.Vector3(); private readonly n = new THREE.Vector3(1, 1, 1);
  /** `few`: on a phone every second pole has nobody, and isn't there */
  constructor(few = false, shapes: readonly Shape[] = atOnce(drawing(bearers(few) + 1))) {
    const bears = bearers(few), last = RIB * (RIBS - 1); this.poles = Array.from({ length: bears }, (_, i) => one(i + 1, .1 + i / (bears - 1) * last, 0, i % 2 ? GOLD : CRIMSON, BEARS));
    this.all = [one(0, -2.5, 0, GOLD, BEARS), ...this.poles, one(20, last + 2.6, 0, CRIMSON, BEATS), ...(few ? [] : [one(21, last + 3.8, .1, GOLD, CLAPS)])];
    this.m = noted(shapes.length); this.movers = shapes.map((shape, i) => ({ shape, at: (_: number, to: THREE.Matrix4) => { to.copy(this.m[i]!); } })); this.puts(0, 0, 0);
  }
  /** the same, its pieces drawn a few in each picture */ static async drawn(few = false): Promise<Moves> { return new Moves(few, await between(drawing(bearers(few) + 1))); }
  get drummer(): Vec { return this.all[1 + this.poles.length]!.a.pos; }
  private put(i: number, x: number, y: number, z: number, yaw: number, pitch = 0, roll = 0, tall = 1): void { this.m[i]!.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(pitch, yaw, roll)), this.n.set(1, tall, 1)); this.n.set(1, 1, 1); }
  puts(t: number, dt: number, bows: number, halts = false, hero: Vec | null = null, eye: Vec | null = null, cart: Vec | null = null): void {
    const { s, up } = stage(t);
    // Bunch a little at the waiting feet and take up the slack beyond them. Every pole,
    // the hands under it and both ends of the paper use the same place along the circuit.
    const past = (back: number): number => {
      if (!cart || back <= 0) return s - back;
      const p = onRing(s - back);
      const gap = Math.hypot(p.x - cart.x, p.z - cart.z);
      return s - back + .24 * Math.max(0, 1 - gap / 4) * Math.min(1, back / 3) * up;
    };
    const rise = (back: number): number => {
      const p = onRing(past(back));
      if (!cart || back < 1) return rises(p.z);
      const near = Math.max(0, 1 - ((p.x - cart.x) ** 2 + (p.z - cart.z) ** 2) / 14);
      return rises(p.z) + .63 * near * near * up * Math.min(1, (back - 1) / 3);
    };
    this.danced += dt * (.25 + .75 * up); this.bow += (bows - this.bow) * Math.min(1, dt * 3); const d = this.danced, bow = this.bow, y = (back: number): number => FLOOR + high(back, d, up) + rise(back) - bow * .55 * Math.max(0, 1 - back / 3) * (1 - rise(back) / RISE);
    for (const o of this.all) {
      const { a } = o, m = onRing(past(o.back)), yaw = heads(past(o.back)), hx = hero ? hero.x - m.x : 9, hz = hero ? hero.z - m.z : 9, to = steps(hx * Math.sin(yaw) + hz * Math.cos(yaw), hx * Math.cos(yaw) - hz * Math.sin(yaw), o.step); o.step += (to - o.step) * Math.min(1, dt * 7); const side = o.aside + o.step, x = m.x + Math.cos(yaw) * side, z = m.z - Math.sin(yaw) * side, vx = dt && !halts ? (x - a.pos.x) / dt : 0, vz = dt && !halts ? (z - a.pos.z) / dt : 0, v = Math.hypot(vx, vz);
      a.pos.x = x; a.pos.z = z; a.facing = yaw; const walks = v > .15 && v < 4; a.vel.x = walks ? vx : 0; a.vel.z = walks ? vz : 0; a.doing = walks ? 'walk' : 'stand';
    }
    // the pearl, on its pole before the one who runs ahead: it swings from side to side and up and down
    const [first] = this.all as [One], swing = Math.sin(d * 1.7) * (.1 + .5 * up), px = first.a.pos.x + Math.sin(first.a.facing) * HOLDS + Math.cos(first.a.facing) * swing, pz = first.a.pos.z + Math.cos(first.a.facing) * HOLDS - Math.sin(first.a.facing) * swing, more = rise(first.back), py = FLOOR + 2.7 + more + Math.sin(d * 2.3) * .22 * up - bow * .3; first.lift = py - more - FLOOR - 2.72;
    this.put(PIECE.pearl, px, py, pz, first.a.facing, 0, -swing * .45); this.put(PIECE.ribs + RIBS + this.poles.length, px, py, pz, first.a.facing, 0, -swing * .45, (POLE + .05 + more) / POLE);
    // the head looks after it, and its jaw snaps
    const h = onRing(s), hy = y(0) + .04, dx = px - h.x, dz = pz - h.z, yaw = Math.atan2(dx, dz), pitch = -Math.atan2(py - hy - .1, Math.hypot(dx, dz)) * .8 + bow * .45, roll = Math.sin(d * 1.7 + 1) * .16 * up; this.put(PIECE.head, h.x, hy, h.z, yaw, pitch, roll);
    const snap = .16 + (.16 + .3 * Math.max(0, Math.sin(d * 4.1)) ** 2) * up; this.m[PIECE.jaw]!.compose(this.v.set(0, -.13, .34), this.q.setFromEuler(this.e.set(snap, 0, 0)), this.n).premultiply(this.m[PIECE.head]!);
    for (let i = 0; i <= RIBS; i++) { const back = .3 + i * RIB, c = onRing(past(back)), f = onRing(past(back - .3)), l = onRing(past(back + .3)); this.put(i < RIBS ? PIECE.ribs + i : PIECE.tail, c.x, y(back), c.z, Math.atan2(f.x - l.x, f.z - l.z), -Math.atan2(y(Math.max(0, back - .3)) - y(back + .3), .6), Math.sin(back * .7 - d * 1.9) * .1 * up); }
    for (const [i, o] of this.poles.entries()) { const { pos, facing } = o.a, top = y(o.back) - .3, more = rise(o.back); o.lift = top - more - FLOOR - 2.06; this.put(PIECE.ribs + RIBS + i, pos.x + Math.sin(facing) * HOLDS - Math.cos(facing) * o.step, top, pos.z + Math.cos(facing) * HOLDS + Math.sin(facing) * o.step, facing, 0, Math.asin(o.step / (POLE + more)), (POLE + more) / POLE); }
    const near = (i: number, a: Live, ahead: number, up2: number, left: number, turn = 0): void => { this.put(i, a.pos.x + Math.sin(a.facing) * ahead + Math.cos(a.facing) * left, FLOOR + up2, a.pos.z + Math.cos(a.facing) * ahead - Math.sin(a.facing) * left, a.facing + turn); }, beats = this.all[1 + this.poles.length]!.a, claps = this.all[2 + this.poles.length]?.a, w = .06 + .15 * (.5 + .5 * Math.sin(d * 8.2));
    near(PIECE.drum, beats, .36, .98, 0); for (const [i, k] of [[PIECE.left, 1], [PIECE.right, -1]] as const) if (claps) near(i, claps, .4, 1.22, w * k, Math.PI / 2); else this.put(i, 0, FLOOR - 40, 0, 0);
    const mid = onRing(past(10)), [a, b] = this.lights; a.x = px; a.z = pz; a.y = py - .4; b.x = mid.x; b.z = mid.z; b.y = y(10) - 1.2;
    if (eye) for (const [i, q] of this.m.entries()) { const e = q.elements, isPole = i >= PIECE.ribs + RIBS; /* (a pole hangs down from its top: the nearest point of it counts) */ const dy = eye.y - e[13]!, long = POLE * e[5]!, off = Math.hypot(e[12]! - eye.x, isPole ? Math.max(0, dy, -dy - long) : dy, e[14]! - eye.z) - (isPole ? .03 : i < PIECE.ribs ? FAR[i]! : FAR_RIB); if (off < CLEAR + BACK) q.scale(this.v.setScalar(clamp((off - CLEAR) / BACK, 1e-4, 1))); }
  }
}
