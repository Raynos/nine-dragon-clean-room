// The game over the chess yard as it is seen and heard: game.ts says where each lantern hangs, here it is hung there, lit or dark, and a wooden clack says that it has come to its point.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Shape } from '../../look/parts/shape';
import { PAGE } from '../../sound/page';
import { EVERY, FIRST, LONG, MOVES, PIECES, ends, hangs } from './game';
import { lanternOf } from './lanterns';
import { HANG, WIRES, Y, point } from './where';

/** a game begins in its middle for whoever comes: so many moves are made already */ export const MADE = 14;
export class Play {
  readonly movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; t = FIRST + MADE * EVERY; /** what came to its point in this picture */ came: { at: Vec; takes: boolean } | null = null;
  private readonly m = Array.from({ length: PIECES.length * 2 }, () => new THREE.Matrix4()); private readonly e = new THREE.Euler(); private readonly q = new THREE.Quaternion(); private readonly v = new THREE.Vector3(); private readonly one = new THREE.Vector3(1, 1, 1);
  constructor() {
    // (pieces of one kind are one shape, made once for each light)
    const made = new Map<string, Shape>(), shape = (sign: string, lit: boolean): Shape => { const k = sign + (lit ? '' : ' dark'); let s = made.get(k); if (!s) made.set(k, s = lanternOf(sign, lit, WIRES - HANG)); return s; };
    this.movers = PIECES.flatMap((p, i) => [true, false].map((lit, k) => ({ shape: shape(p.sign, lit), at: (_: number, to: THREE.Matrix4) => { to.copy(this.m[i * 2 + k]!); } }))); this.puts(0);
  }
  puts(dt: number): void {
    const was = this.t; this.came = null; this.t = (this.t + dt) % LONG; const end = this.t > was ? ends(was, this.t) : null; if (end) { const to = MOVES[end.n]![1], [x, z] = point(to % 9, Math.floor(to / 9)); this.came = { at: { x, y: Y + HANG, z }, takes: end.takes }; }
    for (const [i, p] of PIECES.entries()) {
      const h = hangs(p, this.t), [x, z] = point(h.f, h.r), [ox, oz] = point(0, 0), [ax, az] = point(1, 0), [bx, bz] = point(0, 1), step = Math.hypot(ax - ox, az - oz) || 1, lx = (h.lean[0] * (ax - ox) + h.lean[1] * (bx - ox)) / step, lz = (h.lean[0] * (az - oz) + h.lean[1] * (bz - oz)) / step, idle = Math.sin(this.t * .8 + i * 1.7) * .012, high = Y + HANG + h.up * (WIRES - HANG - 1.1), cord = WIRES - HANG;
      // (it turns about where its cord hangs on the wire, not about itself)
      this.q.setFromEuler(this.e.set(-lz + idle, 0, lx + idle * .7)); this.v.set(0, -cord, 0).applyQuaternion(this.q); this.v.set(this.v.x + x, this.v.y + high + cord, this.v.z + z);
      const [on, off] = h.lit ? [i * 2, i * 2 + 1] : [i * 2 + 1, i * 2]; this.m[on]!.compose(this.v, this.q, this.one); this.m[off]!.makeTranslation(0, -900, 0);
    }
  }
}
const FAR = 38;
/** wood on wood, twice when something was taken */
export function clack(ctx: AudioContext, to: AudioNode, loud: number, takes: boolean): void {
  for (const wait of takes ? [0, .16] : [0]) { const t = ctx.currentTime + .01 + wait; for (const [hz, k, long] of [[620, 1, .09], [1480, .4, .035], [210, .5, .13]] as const) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz * (wait ? .84 : 1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * k, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g).connect(to); o.onended = () => { g.disconnect(); }; o.start(t); o.stop(t + long + .02); } }
}
export function clacks(game: Pick<Game, 'hero'>, play: Play): Extra { return { draw() { const { came } = play; if (!came) return; const h = game.hero.pos, far = Math.hypot(h.x - came.at.x, h.y - came.at.y, h.z - came.at.z), to = far < FAR && PAGE.audio?.into('ambience'); if (to) clack(to.ctx, to.to, (1 - far / FAR) ** 1.5 * .14, came.takes); }, stop() { /* (nothing of it goes on) */ } }; }
