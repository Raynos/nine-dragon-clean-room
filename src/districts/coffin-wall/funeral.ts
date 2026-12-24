// The night funeral of the coffin makers' street. Nobody whose name anybody has to know: one of the street, who is carried past every door of it once, to the altar by the bridge and back before the
// hall, where they rest and then begin again. Four carry, three play, five go behind. They never come into being before his eyes and never go: their way is a ring. They wait for whoever stands in
// front of them, and while there is a fight near.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { Bend } from '../../crowd/poses';
import type { Live } from '../../crowd/view';
import { PAGE } from '../../sound/page';
import { Shape, type Paint } from '../../look/parts/shape';
import type { RGB } from '../../town/clothes';
import type { Doll } from '../../town/jobs';
import { brings, street } from '../../zone/people';
import { Band } from './band';
import { REST, Y } from './where';

/** the ring, x and z, from where they rest: north to the altar, round before the bridge, south past the shops, round again and home */
const KNOTS: readonly (readonly [number, number])[] = [[REST.x, REST.z], [-89.1, -160.4], [-88.6, -165], [-88.1, -168.4], [-86.5, -170.8], [-84, -171.6], [-81.7, -171.8], [-80.5, -171.2], [-81.7, -170.6], [-84.2, -170.4], [-86.8, -169.9], [-88.2, -167.6], [-88.4, -164], [-88.3, -158], [-88.1, -151], [-88.2, -142], [-88, -137.5], [-87.6, -133.6], [-87.7, -131.6], [-88.3, -130.9], [-88.9, -131.6], [-89, -133.6], [-88.7, -142], [-88.6, -149.5], [-88.9, -153.6]];
const curve = new THREE.CatmullRomCurve3(KNOTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
const STEPS = 480, POINTS = curve.getSpacedPoints(STEPS); export const LONG = curve.getLength();
/** the point of the ring so many metres on */
export function onRing(s: number): { x: number; z: number } { const k = ((s / LONG % 1) + 1) % 1 * STEPS, i = Math.floor(k), a = POINTS[i % STEPS]!, b = POINTS[(i + 1) % STEPS]!, f = k - i; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }; }
/** m to the altar */ export const ALTAR = (() => { let best = 0, m = Infinity; for (let s = 0; s < LONG; s += .1) { const p = onRing(s), d = Math.hypot(p.x + 83.6, p.z + 171.7); if (d < m) { m = d; best = s; } } return best; })();

/** m/s; s at rest, before the altar, and to lift it */ export const PACE = { goes: .62, rests: 55, altar: 14, lifts: 2.4 } as const;
/** where it is: how far along the ring, and how high it is lifted (0 on its trestles to 1) */
export function stage(t: number): { s: number; up: number; goes: boolean; round: number } {
  const { goes, rests, altar, lifts } = PACE, a = ALTAR / goes, all = rests + lifts + a + altar + (LONG - ALTAR) / goes + lifts, round = Math.floor(t / all); let u = t - round * all;
  if (u < rests) return { s: 0, up: 0, goes: false, round }; u -= rests; if (u < lifts) return { s: 0, up: u / lifts, goes: false, round }; u -= lifts;
  if (u < a) return { s: u * goes, up: 1, goes: true, round }; u -= a; if (u < altar) return { s: ALTAR, up: 1, goes: false, round }; u -= altar;
  return u * goes < LONG - ALTAR ? { s: ALTAR + u * goes, up: 1, goes: true, round } : { s: LONG, up: clamp(1 - (u - (LONG - ALTAR) / goes) / lifts, 0, 1), goes: false, round };
}
/** m between the two ends that go on the ring */ const HALF = 1.45;
/** the coffin's middle, and which way it points */
export function bier(s: number): { x: number; z: number; yaw: number } { const a = onRing(s + HALF), b = onRing(s - HALF); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: Math.atan2(a.x - b.x, a.z - b.z) }; }

const p = new THREE.Vector3(), out = new THREE.Vector3();
const both = (l: readonly [number, number, number], r: readonly [number, number, number]): Bend => (d: Doll) => { const k = (d.rig.m.H + d.rig.m.sole) / 1.7; d.reach('armL', 'foreL', 'handL', p.set(l[0] * k, l[1] * k, l[2] * k), out.set(.6, -1, -.2)); d.reach('armR', 'foreR', 'handR', p.set(r[0] * k, r[1] * k, r[2] * k), out.set(-.6, -1, -.2)); };
/** the pole on the inner shoulder: that hand lies on it, the other hangs with a cloth in it */
const BEARS: Record<'L' | 'R', Bend> = { L: both([.17, 1.42, .2], [-.24, .84, .06]), R: both([.24, .84, .06], [-.17, 1.42, .2]) };
const HORN = both([.03, 1.38, .34], [-.03, 1.32, .44]), GONG: Bend = (d: Doll, t: number) => { const hit = Math.max(0, Math.sin(t * .75)) ** 9; both([.2, 1.18, .42], [-.2 + .22 * hit, 1.1, .3 + .06 * hit])(d, t); };
const WHITE: RGB = [.62, .59, .52], HEMP: RGB = [.46, .39, .28], BLACK: RGB = [.045, .045, .05];
interface One { a: Live; /** m before the coffin, and to its left */ ahead: number; aside: number; tied: boolean }
const VOICES = ['tiles', 'shop', 'porter', 'granny', 'bun', 'skewer'] as const;
function one(n: number, ahead: number, aside: number, voice: typeof VOICES[number], pose: Live['pose'], coat: RGB, tied = false, tall = 1): One {
  return { ahead, aside, tied, a: { who: { id: `coffin-wall/funeral/${n}`, role: 'watcher', voice, seed: 8300 + n * 37, pace: 0, stops: [], walks: [] }, pos: { x: REST.x, y: Y + .03, z: REST.z }, vel: { x: 0, y: 0, z: 0 }, facing: Math.PI, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null, pose, holds: [], wears: { coat, trim: HEMP, legs: coat === WHITE ? HEMP : BLACK }, tall } };
}
/** m up to the pole, as those are tall who carry it */ const POLE = 1.4, ASIDE = .24;
export class Funeral implements Extra {
  private readonly gone: () => void; private t = PACE.rests - 14; private held = 0; private readonly band = new Band(); private readonly all: One[]; private ran = false; private readonly head: { pos: Vec; vel: Vec } = { pos: { x: 0, y: Y, z: 0 }, vel: { x: 0, y: 0, z: 0 } };
  constructor(private readonly game: Game, private readonly at: Moves) {
    this.all = [
      one(0, 5.6, 0, 'tiles', 'fold', WHITE), one(1, 4.1, .55, 'porter', GONG, BLACK), one(2, 4, -.5, 'skewer', null, BLACK), one(3, 2.9, 0, 'porter', HORN, BLACK),
      one(4, HALF, ASIDE + .18, 'porter', BEARS.R, WHITE, true), one(5, HALF, -ASIDE - .18, 'skewer', BEARS.L, WHITE, true), one(6, -HALF, ASIDE + .18, 'skewer', BEARS.R, WHITE, true), one(7, -HALF, -ASIDE - .18, 'porter', BEARS.L, WHITE, true),
      one(8, -3.1, .1, 'granny', 'old', WHITE), one(9, -3.9, -.5, 'shop', 'listen', WHITE), one(10, -4.2, .5, 'bun', 'fold', WHITE), one(11, -5.2, -.3, 'shop', 'fold', HEMP), one(12, -5.6, .45, 'tiles', 'listen', HEMP),
    ];
    this.all[2]!.a.job = 'drum'; this.puts(0); const live = this.all.map((o) => o.a), box = { min: { x: -92, y: Y - 1, z: -175 }, max: { x: -79, y: Y + 3, z: -128 } };
    this.gone = brings(game.scene, { on: 'coffin-wall', box, wakes: 40, mute: true, now: () => live });
  }
  /** somebody stands in their way, or there is a fight */
  private get waits(): boolean {
    const { hero, fight } = this.game, { x, z } = onRing(stage(this.t).s + 6.4), h = hero.pos; if (Math.abs(h.y - Y) < 2) { if (Math.hypot(h.x - x, h.z - z) < 1) return true; const b = bier(stage(this.t).s), dx = h.x - b.x, dz = h.z - b.z, along = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw), side = dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw); if (along > 1.2 && along < 6.6 && Math.abs(side) < .75) return true; }
    return fight.foes.some((f) => f.alive && f.awake && !f.yielded && Math.abs(f.pos.y - Y) < 3 && Math.hypot(f.pos.x - this.head.pos.x, f.pos.z - this.head.pos.z) < 11);
  }
  tick(dt: number): void {
    const { hero } = this.game, d = Math.hypot(hero.pos.x - this.head.pos.x, hero.pos.y - Y, hero.pos.z - this.head.pos.z); if (d > 70) { this.frees(); return; }
    this.held = this.waits ? 1 : Math.max(0, this.held - dt); const { goes } = stage(this.t), moves = this.held <= 0; if (moves) this.t += dt; this.puts(goes && moves ? dt : 0);
    if (goes && moves) { if (!street.runs) { street.runs = this.head; this.ran = true; } } else this.frees();
  }
  private frees(): void { if (this.ran && street.runs === this.head) street.runs = null; this.ran = false; }
  private puts(dt: number): void {
    const { s, up } = stage(this.t), b = bier(s), fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
    for (const { a, ahead, aside, tied } of this.all) {
      const was = { ...a.pos }; let yaw = b.yaw, x = b.x + fx * ahead + fz * aside, z = b.z + fz * ahead - fx * aside;
      if (!tied) { const m = onRing(s + ahead), n = onRing(s + ahead + .5), l = onRing(s + ahead - .5); yaw = Math.atan2(n.x - l.x, n.z - l.z); x = m.x + Math.cos(yaw) * aside; z = m.z - Math.sin(yaw) * aside; }
      a.pos.x = x; a.pos.z = z; a.facing = yaw; a.vel.x = dt ? (x - was.x) / dt : 0; a.vel.z = dt ? (z - was.z) / dt : 0; const v = Math.hypot(a.vel.x, a.vel.z); if (v > 3) a.vel.x = a.vel.z = 0; a.doing = v > .15 && v <= 3 ? 'walk' : 'stand';
    }
    const { a } = this.all[0]!; Object.assign(this.head.pos, a.pos); Object.assign(this.head.vel, a.vel); this.at.puts(b, up, this.all[1]!.a, this.all[2]!.a, this.all[3]!.a, dt);
  }
  draw(): void { const { goes } = stage(this.t), h = this.game.hero.pos, b = this.all[3]!.a.pos, d = Math.hypot(h.x - b.x, (h.y - b.y) * 1.6, h.z - b.z), to = PAGE.audio?.into('ambience'); if (to) this.band.plays(to.ctx, to.to, goes && this.held <= 0, d); }
  stop(): void { this.frees(); this.gone(); this.band.stop(); }
}

const LOG: Paint = { scan: 'wood-dark', tint: [1.7, 1.3, .98], wet: .3, grime: .5 }, ROPE: Paint = { scan: 'wood-planks', tint: [1.7, 1.5, 1.1], wet: 0, grime: .3 }, BRASS: Paint = { scan: 'metal-flaking', tint: [1.7, 1.15, .4], wet: .7, grime: .2 }, SKIN: Paint = { scan: 'plain', tint: [1.5, 1.35, 1.1], wet: 0, grime: .3 }, REDS: Paint = { scan: 'wood-dark', tint: [2.6, .4, .3], wet: .4, grime: .2 };
/** What is carried, as it moves: the coffin with its lanterns (`group`), the poles, the gong, the drum and the horn (`movers`), and where the light is */
export class Moves {
  readonly group = new THREE.Group(); readonly light: Vec = { x: REST.x, y: Y + 1.5, z: REST.z }; private readonly m = Array.from({ length: 4 }, () => new THREE.Matrix4()); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(0, 0, 0, 'YXZ'); private readonly v = new THREE.Vector3(); private readonly n = new THREE.Vector3(1, 1, 1); private walked = 0;
  readonly movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[];
  constructor() {
    const poles = new Shape(), gong = new Shape(), drum = new Shape(), horn = new Shape();
    for (const x of [-ASIDE, ASIDE]) poles.tube([[x, 0, -1.95], [x, 0, 1.95]], .038, LOG, 8, true); for (const z of [-.7, .7]) { poles.box([-ASIDE - .1, .02, z - .035], [ASIDE + .1, .09, z + .035], LOG, { bevel: .01 }); for (const x of [-.36, .36]) poles.tube([[x * .7, .05, z], [x, -.2, z], [x, -.84, z]], .013, ROPE, 5); poles.tube([[-.36, -.84, z], [.36, -.84, z]], .013, ROPE, 5); }
    gong.tube([[0, 0, -.02], [0, 0, .02]], .19, BRASS, 20, true); gong.tube([[0, .19, 0], [0, .3, 0]], .006, ROPE, 4);
    drum.tube([[0, -.1, 0], [0, .1, 0]], .2, REDS, 18); drum.tube([[0, .1, 0], [0, .115, 0]], .205, SKIN, 18, true); drum.tube([[-.19, .1, 0], [-.12, .5, -.12], [.12, .5, -.12], [.19, .1, 0]], .012, ROPE, 5);
    horn.tube([[0, 0, 0], [0, -.09, .34]], .016, LOG, 8, true); [[.34, .02], [.38, .035], [.41, .055], [.435, .078]].forEach(([z, r], i, a) => { const e = a[i + 1]; if (e) horn.tube([[0, -.265 * z!, z!], [0, -.265 * e[0]!, e[0]!]], r!, BRASS, 14); });
    this.movers = [poles, gong, drum, horn].map((shape, i) => ({ shape, at: (_: number, to: THREE.Matrix4) => { to.copy(this.m[i]!); } }));
  }
  private put(i: number, x: number, y: number, z: number, yaw: number, roll = 0): void { this.m[i]!.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(0, yaw, roll)), this.n); }
  puts(b: { x: number; z: number; yaw: number }, up: number, g: Live, d: Live, h: Live, dt: number): void {
    this.walked += dt; const sway = up * Math.sin(this.walked * 5.4) * .012, y = Y + REST.high + (POLE - .82 - REST.high) * up + sway, at = (a: Live, i: number, ahead: number, high: number, left = 0): void => { this.put(i, a.pos.x + Math.sin(a.facing) * ahead + Math.cos(a.facing) * left, Y + high, a.pos.z + Math.cos(a.facing) * ahead - Math.sin(a.facing) * left, a.facing); };
    this.group.position.set(b.x, y, b.z); this.group.rotation.set(0, b.yaw, sway * 1.5); this.put(0, b.x, y + .82, b.z, b.yaw, sway * 1.5); at(g, 1, .46, .93, .2); at(d, 2, .34, .92); at(h, 3, .12, 1.5); this.light.x = b.x; this.light.z = b.z; this.light.y = y + 1.05;
  }
}
