// What falls off the city while he is on the low road: a paper lantern that still burns, an open umbrella that sails, a case that comes straight down. Each drops out of the dark high above the yard, lands in the net
// (net.ts), and the net gives and swings. Seven of them, one about every quarter of a minute; what has come down stays, and only when he has gone well away does it begin again.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { lantern } from '../../look/parts/parts';
import { Shape } from '../../look/parts/shape';
import { PAGE } from '../../sound/page';
import { thing, type Kind } from './found';
import { FREE, high, net } from './net';
import { NET } from './where';

/** what, how fast it falls at last (m/s), how heavily it lands (0 to 1), m it sways to each side */
export const WHAT: readonly (readonly [kind: Kind | 'lantern', seed: number, fast: number, heavy: number, sways: number])[] = [['lantern', 1, 3.2, .12, 1.2], ['case', 7, 17, 1, 0], ['open', 6, 2.6, .1, 1.6], ['bag', 6, 13, .6, 0], ['lantern', 4, 2.8, .12, 1.5], ['hat', 5, 3.8, .12, 1.1], ['case', 3, 16, .9, .05]];
/** m over the net where one begins to see them; s before the first, and from one to the next */ export const FROM = 46, FIRST = 5, EVERY = 15;
/** s of each one's fall */ export const long = (i: number): number => FROM / WHAT[i]![2];
/** s after which it lies still for good */ export const ALL = FIRST + EVERY * (WHAT.length - 1) + 24;
const beginning = (i: number): number => FIRST + i * EVERY;
/** s since it landed, or less than nothing while it is still on its way */ export const since = (i: number, t: number): number => t - beginning(i) - long(i);
/** how much deeper than at rest the net hangs: 1 is its own depth once more. It gives, swings and is still */
export function gives(t: number): number { let d = 0; for (const [i, [, , , heavy]] of WHAT.entries()) { const u = since(i, t); if (u > 0 && u < 6) d += heavy * .3 * Math.exp(-1.25 * u) * Math.sin(u * 7.5); } return d; }
/** where it is, and how far it has turned (radians, in its own two ways); null: it hasn't begun */
export function fallen(i: number, t: number): { x: number; y: number; z: number; tip: number; yaw: number } | null {
  const [, seed, fast, heavy, sways] = WHAT[i]!, u = since(i, t), [x, z] = FREE[i]!, rest = NET.y + (high(x, z) - NET.y) * (1 + gives(t)) + .03; if (t < beginning(i)) return null;
  if (u < 0) { const k = Math.min(1, -u / 1.2), a = u * 1.7 + seed; return { x: x + Math.sin(a) * sways * k, y: rest - u * fast, z: z + Math.sin(a * .7) * sways * .6 * k, tip: sways ? Math.cos(a) * .5 * k : u * 2.6, yaw: seed + u * (sways ? .5 : 1.3) }; }
  // (twice it hops, the second time half as far)
  const hop = (from: number, secs: number, up: number): number => { const v = (u - from) / secs; return v > 0 && v < 1 ? 4 * v * (1 - v) * up : 0; }; return { x, y: rest + hop(.22, .85, .15 + heavy * .75) + hop(1.07, .5, heavy * .22), z, tip: heavy > .5 ? Math.sin(Math.min(1, u / 1.4) * Math.PI) * .5 : 0, yaw: seed };
}

/** up there no lamp reaches it: whatever falls has a little light of its own, or it would be a black dot before the towers */
class Lit extends Shape { override point(...[at, normal, u, v, paint, ...rest]: Parameters<Shape['point']>): number { return super.point(at, normal, u, v, { ...paint, glow: (paint.glow ?? 0) + .05 }, ...rest); } }
function piece(kind: Kind | 'lantern', seed: number): Shape {
  const s = new Lit(); if (kind === 'lantern') s.at([0, .3, 0], 0, () => { lantern(s, { size: .34, colour: seed % 3 ? [1, .3, .08] : [1, .55, .14] }); });
  /* (an umbrella comes down with its handle below) */ else if (kind === 'open') { s.at([0, .1, 0], 0, () => { thing(s, kind, seed, false, [0, -.25, 0]); }, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)); s.tube([[0, .28, 0], [0, -.62, 0], [.05, -.69, 0], [.1, -.62, 0]], .014, { scan: 'wood-dark', tint: [.6, .45, .3] }, 5); }
  else thing(s, kind, seed, false); s.lamps.length = 0; return s;
}
export class Falls {
  readonly movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; t = 0; /** what landed in this picture */ landed: { at: Vec; heavy: number } | null = null;
  private readonly m = Array.from({ length: WHAT.length + 1 }, () => new THREE.Matrix4()); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(0, 0, 0, 'YXZ'); private readonly v = new THREE.Vector3(); private readonly k = new THREE.Vector3();
  constructor() { const shapes = [net(), ...WHAT.map(([kind, seed]) => piece(kind, seed))]; this.movers = shapes.map((shape, i) => ({ shape, at: (_: number, to: THREE.Matrix4) => { to.copy(this.m[i]!); } })); this.puts(0, 0); }
  /** `far`: m from the eye to the net */
  puts(dt: number, far: number): void {
    const was = this.t; this.landed = null; if (far < 75) this.t += dt; else if (this.t > ALL) this.t = 0; const k = 1 + gives(this.t);
    this.m[0]!.compose(this.v.set(0, NET.y * (1 - k), 0), this.q.identity(), this.k.set(1, k, 1));
    for (const i of WHAT.keys()) { const p = fallen(i, this.t), m = this.m[i + 1]!; if (!p) { m.makeTranslation(0, -900, 0); continue; } m.compose(this.v.set(p.x, p.y, p.z), this.q.setFromEuler(this.e.set(p.tip, p.yaw, 0)), this.k.setScalar(WHAT[i]![4] ? 1.5 : 1.25)); if (since(i, was) < 0 && since(i, this.t) >= 0) this.landed = { at: { x: p.x, y: p.y, z: p.z }, heavy: WHAT[i]![3] }; }
  }
}
const FAR = 34;
/** ropes that take a weight: a dull blow and a creak, quieter the lighter it is and the farther he stands */
export function creaks(ctx: AudioContext, to: AudioNode, heavy: number, far: number): void {
  const loud = far >= FAR ? 0 : (1 - far / FAR) ** 1.6 * (.05 + heavy * .16); if (loud < .002) return; const t = ctx.currentTime + .01;
  for (const [from, down, begins, long, k, type] of [[96, 48, 0, .34, 1, 'sine'], [310, 236, .1, .5, .16, 'triangle'], [262, 330, .62, .46, .1, 'triangle'], [298, 240, 1.2, .5, .06, 'triangle']] as const) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t + begins); o.frequency.exponentialRampToValueAtTime(down, t + begins + long); g.gain.setValueAtTime(0, t + begins); g.gain.linearRampToValueAtTime(loud * k, t + begins + .02); g.gain.exponentialRampToValueAtTime(.0001, t + begins + long); o.connect(g).connect(to); o.onended = () => { g.disconnect(); }; o.start(t + begins); o.stop(t + begins + long + .02); }
}
export function hears(game: Pick<Game, 'hero'>, falls: Falls): Extra { return { draw() { const { landed } = falls; if (!landed) return; const to = PAGE.audio?.into('ambience'), h = game.hero.pos; if (to) creaks(to.ctx, to.to, landed.heavy, Math.hypot(h.x - landed.at.x, h.y - landed.at.y, h.z - landed.at.z)); }, stop() { /* (nothing of it goes on) */ } }; }
