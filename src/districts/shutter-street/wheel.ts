// The hoops of keys on the mast turn: slowly by themselves, faster in a gust from the sea, and when somebody runs through under them they are set going and ring for a while.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { between } from '../../core/breath';
import type { Vec } from '../../core/hook';
import type { Shape } from '../../look/parts/shape';
import { PAGE } from '../../sound/page';
import { HOOPS, MAST, hoop, hooping, pennant } from './keys';
import { Y } from './plan';

/** how hard the wind blows from the sea, 0 to 1 */ export const gust = (t: number): number => Math.max(0, Math.sin(t * .23) * .6 + Math.sin(t * .071 + 2) * .5 + Math.sin(t * .61) * .15);
/** how fast he can set them going at most (times their own pace), and s until half of it is gone */ export const MOST = 9, HALF = 5;
export class Wheel {
  readonly movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; t = 0; /** 0 to 1: how much of a push is left */ push = 0;
  private readonly turned = HOOPS.map((_, i) => i * 1.3); private readonly m = Array.from({ length: HOOPS.length + 1 }, () => new THREE.Matrix4()); private readonly e = new THREE.Euler(0, 0, 0, 'YXZ'); private readonly q = new THREE.Quaternion(); private readonly v = new THREE.Vector3(); private readonly one = new THREE.Vector3(1, 1, 1);
  /** the same with its hoops made a few threads in each picture */
  static async making(): Promise<Wheel> { const all: Shape[] = []; for (const k of HOOPS.keys()) all.push(await between(hooping(k))); return new Wheel(all); }
  constructor(hoops: readonly Shape[] = HOOPS.map((_, k) => hoop(k))) { this.movers = [...hoops, pennant()].map((shape, i) => ({ shape, at: (_s: number, to: THREE.Matrix4) => { to.copy(this.m[i]!); } })); this.puts(0); }
  /** somebody at `at` moves `fast` m/s: under the lowest hoop that sets them going */
  passes({ x, y, z }: Vec, fast: number, dt: number): void { if (fast > 1 && y > Y - 1 && y < Y + 11 && Math.hypot(x - MAST[0], z - MAST[1]) < HOOPS[0].r + .5) this.push = Math.min(1, this.push + dt * fast * .16); }
  /** how lively they ring, 0 to 1 */ get rings(): number { return Math.min(1, .12 + gust(this.t) * .3 + this.push * .8); }
  puts(dt: number): void {
    this.t += dt; this.push *= .5 ** (dt / HALF); const g = gust(this.t), pace = 1 + g * 1.6 + this.push * (MOST - 1);
    for (const [i, { y, turns }] of HOOPS.entries()) { this.turned[i]! += turns * pace * dt; const lean = .012 + g * .02 + this.push * .012, a = this.t * (.7 + i * .13); this.m[i]!.compose(this.v.set(MAST[0], Y + y, MAST[1]), this.q.setFromEuler(this.e.set(Math.sin(a) * lean, this.turned[i]!, Math.cos(a * 1.1) * lean)), this.one); }
    /* (the wind comes from the sea, so the pennant points up the street) */ this.m[HOOPS.length]!.compose(this.v.set(MAST[0], Y + 11.3, MAST[1]), this.q.setFromEuler(this.e.set(0, Math.PI / 2 + Math.sin(this.t * .9) * .3 + Math.sin(this.t * 2.3) * .1, -.25 * (1 - g))), this.one);
  }
}
const FAR = 30, NOTES = [1661, 1865, 2093, 2489, 2794, 3136, 3729] as const;
/** a few keys that touch: thin and high, each a little beside the last */
export function chime(ctx: AudioContext, to: AudioNode, loud: number, dice: () => number = Math.random): void {
  const n = 1 + Math.floor(dice() * 3); for (let i = 0; i < n; i++) {
    const at = ctx.currentTime + .01 + i * (.05 + dice() * .09), base = NOTES[Math.floor(dice() * NOTES.length)]! * (.985 + dice() * .03);
    for (const [times, k, long] of [[1, 1, .7], [2.76, .35, .28]] as const) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = base * times; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud * k * (.5 + dice() * .5), at + .003); g.gain.exponentialRampToValueAtTime(.00005, at + long); o.connect(g).connect(to); o.onended = () => { g.disconnect(); }; o.start(at); o.stop(at + long + .02); }
  }
}
export function rings(game: Pick<Game, 'hero'>, wheel: Wheel, dice: () => number = Math.random): Extra {
  let next = 1; const was = { ...game.hero.pos }; return {
    draw(dt: number) { const p = game.hero.pos, fast = dt > 0 ? Math.hypot(p.x - was.x, p.z - was.z) / dt : 0; Object.assign(was, { x: p.x, y: p.y, z: p.z }); /* (put somewhere else is not run) */ if (fast < 25) wheel.passes(p, fast, dt);
      next -= dt; if (next > 0) return; next = (.14 + dice() * .5) / wheel.rings ** 1.2 * .35; const far = Math.hypot(p.x - MAST[0], p.y - Y - 4, p.z - MAST[1]), to = far < FAR && PAGE.audio?.into('ambience'); if (to) chime(to.ctx, to.to, (1 - far / FAR) ** 1.7 * (.012 + wheel.rings * .03), dice); },
    stop() { /* (nothing of it goes on) */ },
  };
}
