// Waltz steps for one of two who dance: every foot comes down on its beat and stays where it is until its next one. Long on one, to the side on two, closed on three;
// the other foot begins the next bar. The body rises on two and three. Whoever calls it says where that body is; the feet find their own way there.
//
//   const feet = new Steps(body, true);   feet.tick(dt, { x, z, yaw }, at, beat, floor)   `at`: the dance's clock in beats, `beat`: how long one is (s)
//   feet.rise                             m the body is higher than when it stands: for `pos.y` and for the hands
//   feet.stop()                           from here on it walks by itself again
import type { Hero } from '../../hero/hero';

export const WALTZ = { /** beats a foot is on its way */ swing: 0.94, /** m: how high it goes, how far out on two, half of how far apart they stand */ lift: 0.035, out: 0.08, half: 0.085, /** m down on one, up on two and three; rad the heels come up */ sinks: 0.018, rises: 0.022, heel: 0.34, /** how fast they get on over a bar, at each beat: 1 is their mean pace */ pace: [1.3, 1.0, 0.7] } as const;
const smooth = (k: number): number => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); }, mod = (a: number, n: number): number => ((a % n) + n) % n, turned = (a: number): number => mod(a + Math.PI, Math.PI * 2) - Math.PI;
/** how much faster or slower than their mean pace they get on at this moment of the bar */
export function pace(at: number): number { const b = mod(at, 3), i = Math.floor(b), p = WALTZ.pace, k = smooth(b - i); return p[i]! + (p[(i + 1) % 3]! - p[i]!) * k; }
/** how much of a bar's quarter turn is done after so much of the bar: begun at once, nearly even, never thrown */
export const quarter = (k: number): number => 0.6 * k + 0.4 * smooth(k);
/** which foot comes down on this beat: he begins on his left one, she on her right one */
export const lands = (beat: number, leads: boolean): 'L' | 'R' => ((mod(beat, 2) === 0) === leads ? 'L' : 'R');

interface Foot { x: number; y: number; z: number; yaw: number; pitch: number; slope: number; planted: boolean; u: number }
interface Anim { /** m: how high the ball of the foot lies over the sole; a foot's `y` is the ball's */ ballH: number; feet: Record<'L' | 'R', Foot>; stepFeet?: unknown; wasMoving: boolean }
interface At { x: number; z: number; yaw: number }
export class Steps {
  rise = 0; private was: At | null = null; private readonly go = { x: 0, z: 0, yaw: 0 }; private readonly from: Record<'L' | 'R', At> = { L: { x: 0, z: 0, yaw: 0 }, R: { x: 0, z: 0, yaw: 0 } }; private on = -1; private readonly anim: Anim; private readonly s: number;
  constructor(body: Hero, private readonly leads: boolean) { this.anim = body.anim as unknown as Anim; this.s = body.rig.m.H / 1.75; this.anim.stepFeet = (): void => { this.anim.wasMoving = false; }; }
  /** where a foot belongs beside a body that stands there */
  private place(side: 'L' | 'R', a: At, out: number, ahead: number): At { const k = (side === 'L' ? 1 : -1) * (WALTZ.half + out) * this.s, sin = Math.sin(a.yaw), cos = Math.cos(a.yaw); return { x: a.x + cos * k + sin * ahead, z: a.z - sin * k + cos * ahead, yaw: a.yaw }; }
  /** `then`: where this body will be so many beats from now, if the dance knows it; or it is guessed from how fast it goes */
  tick(dt: number, me: At, at: number, beat: number, floor: number, then?: (beats: number) => At): void {
    floor += this.anim.ballH; const { feet } = this.anim, { go } = this, first = !this.was;
    if (this.was && dt > 0) { const k = Math.min(1, dt * 9); go.x += ((me.x - this.was.x) / dt - go.x) * k; go.z += ((me.z - this.was.z) / dt - go.z) * k; go.yaw += (turned(me.yaw - this.was.yaw) / dt - go.yaw) * k; } this.was = { ...me };
    const next = Math.floor(at) + 1, k = 1 - (next - at) / WALTZ.swing, side = lands(next, this.leads), b3 = mod(at, 3);
    this.rise = this.s * (-WALTZ.sinks * smooth(1 - Math.abs(b3 < 1.5 ? b3 - 0.25 : b3 - 3.25) / 0.8) + WALTZ.rises * smooth((b3 - 0.7) / 0.6) * smooth((3 - b3) / 0.5)); const heel = WALTZ.heel * smooth((b3 - 0.8) / 0.5) * smooth((3 - b3) / 0.45);
    for (const q of ['L', 'R'] as const) {
      const f = feet[q]; f.slope = 0; if (first) { Object.assign(f, this.place(q, me, 0, 0), { y: floor, planted: true, u: 1, pitch: 0 }); }
      if (q === side && k > 0) {
        // (it goes to where the body will be, a little ahead of it, so that the body passes over it while it stands)
        if (this.on !== next) { this.on = next; Object.assign(this.from[q], { x: f.x, z: f.z, yaw: f.yaw }); }
        const left = (next - at) * beat, over = left + 0.52 * beat, to = this.place(q, then ? then(over / beat) : { x: me.x + go.x * over, z: me.z + go.z * over, yaw: me.yaw + go.yaw * over }, mod(next, 3) === 1 ? WALTZ.out / 2 : 0, 0), a = this.from[q], e = smooth(k);
        f.x = a.x + (to.x - a.x) * e; f.z = a.z + (to.z - a.z) * e; f.yaw = a.yaw + turned(to.yaw - a.yaw) * e; f.y = floor + WALTZ.lift * this.s * Math.sin(Math.PI * Math.min(1, k)); f.pitch = 0.3 * Math.sin(Math.PI * Math.min(1, k)) * (1 - k) + heel * k; f.planted = false; f.u = k;
      } else { f.planted = true; f.u = 1; f.y = floor; f.pitch = heel; }
    }
  }
  /** as after a cut in a film: both feet stand under the body at once */
  cut(): void { this.was = null; this.on = -1; this.go.x = this.go.z = this.go.yaw = 0; }
  stop(): void { delete this.anim.stepFeet; this.rise = 0; for (const f of Object.values(this.anim.feet)) { f.planted = true; f.pitch = 0; } }
}
