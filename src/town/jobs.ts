// What people's bodies do at work, put over the hero kit's own animation: where the arms go, and the legs of who sits. The
// same poses go over a real body near by and into the figures far off (figures.ts), so a cook is a cook at any distance.
// Everything repeats after LOOP seconds. Nothing here knows who works or where (life.ts).
import { Quaternion, Vector3 } from 'three/webgpu';
import type { Rig } from '../hero/skeleton';

export type Job = 'sit' | 'carry' | 'cook' | 'sell' | 'watch' | 'drum' | 'parcel' | 'lean' | 'kite' | 'cheer' | 'point' | 'duck' | 'wave' | 'ride' | 'astride';
export const JOBS: readonly Job[] = ['sit', 'carry', 'cook', 'sell', 'watch', 'drum', 'parcel', 'lean', 'kite', 'cheer', 'point', 'duck', 'wave', 'ride', 'astride'];
/** on a bicycle, going or not */
export const rides = (j: Job | null | undefined): boolean => j === 'ride' || j === 'astride';
/** s */
export const LOOP = 2;

const _q = new Quaternion(), _a = new Vector3(), _b = new Vector3();
/** a skeleton whose pose can be read and bent, in the person's own space: x is their left, y up, z ahead */
export class Doll {
  readonly q: Quaternion[]; readonly hips = new Vector3();
  readonly wq: Quaternion[]; readonly wp: Vector3[];
  constructor(readonly rig: Rig) { const n = rig.names.length; this.q = Array.from({ length: n }, () => new Quaternion()); this.wq = Array.from({ length: n }, () => new Quaternion()); this.wp = Array.from({ length: n }, () => new Vector3()); this.of = new Float64Array(n * 4).fill(NaN); this.nth = new Float64Array(n); this.over = new Float64Array(n).fill(-1); }
  set(q: readonly Quaternion[], hips: Vector3): void { q.forEach((x, i) => { if (i < this.q.length) this.q[i].copy(x); }); this.hips.copy(hips); }
  /** What each bone was worked out from: its turn, and which working-out of the bone it hangs on. A pose is some ten small turns with a solve() after each, and each changes a few bones:
   * what hangs on none of those is there already, to the last bit */
  private readonly of: Float64Array; private readonly nth: Float64Array; private readonly over: Float64Array; private count = 0; private readonly low = new Vector3(NaN, NaN, NaN);
  /** somebody else has written where the bones are (body.ts, between two poses): all of them have to be worked out again */
  stale(): void { this.of.fill(NaN); this.low.x = NaN; }
  solve(): void {
    const { q, of, nth, over, hips, low } = this, { parent } = this.rig;
    for (let i = 0, n = q.length, k = 0; i < n; i++, k += 4) {
      const a = q[i], p = parent[i];
      if (a.x !== of[k] || a.y !== of[k + 1] || a.z !== of[k + 2] || a.w !== of[k + 3] || (p < 0 ? hips.x !== low.x || hips.y !== low.y || hips.z !== low.z : nth[p] !== over[i])) this.one(i);
    }
  }
  private one(i: number): void {
    const p = this.rig.parent[i], a = this.q[i], { of } = this, k = i * 4;
    of[k] = a.x; of[k + 1] = a.y; of[k + 2] = a.z; of[k + 3] = a.w; this.nth[i] = ++this.count;
    if (p < 0) { this.wq[i].copy(a); this.wp[i].copy(this.hips); this.low.copy(this.hips); return; }
    this.over[i] = this.nth[p];
    this.wq[i].copy(this.wq[p]).multiply(this.q[i]);
    this.wp[i].copy(this.rig.localPos[i]).applyQuaternion(this.wq[p]).add(this.wp[p]);
  }
  /** turn bone `b` so that the one after it lies that way */
  aim(b: string, next: string, x: number, y: number, z: number): void {
    const { rig } = this, i = rig.id[b], p = rig.parent[i];
    _q.copy(this.wq[p]).invert();
    _b.set(x, y, z).normalize().applyQuaternion(_q);
    _a.copy(rig.localPos[rig.id[next]]).normalize().applyQuaternion(rig.localQ[i]);
    this.q[i].setFromUnitVectors(_a, _b).multiply(rig.localQ[i]);
    this.one(i); this.one(rig.id[next]);
  }
  /** Two bones, `a` and `b`, so that `c` is at that point, or as near as they reach; the joint between goes towards `bend` */
  reach(a: string, b: string, c: string, to: Vector3, bend: Vector3): void {
    const { rig } = this, l1 = rig.localPos[rig.id[b]].length(), l2 = rig.localPos[rig.id[c]].length(), from = this.wp[rig.id[a]], d = to.clone().sub(from), far = Math.min(Math.max(d.length(), 1e-3), (l1 + l2) * 0.999), u = d.normalize();
    const k = Math.min(1, Math.max(-1, (l1 * l1 + far * far - l2 * l2) / (2 * l1 * far))), side = bend.clone().addScaledVector(u, -bend.dot(u)).normalize(), joint = u.clone().multiplyScalar(k * l1).addScaledVector(side, Math.sqrt(1 - k * k) * l1), low = u.clone().multiplyScalar(far).sub(joint);
    this.aim(a, b, joint.x, joint.y, joint.z); this.aim(b, c, low.x, low.y, low.z);
  }
  /** an arm: the upper half that way, the lower half that way; x is out from the body, on either side */
  arm(side: 'L' | 'R', up: readonly [number, number, number], low: readonly [number, number, number]): void {
    const s = Math.sign(this.rig.restPos[this.rig.id['arm' + side]].x) || 1;
    this.aim('arm' + side, 'fore' + side, up[0] * s, up[1], up[2]);
    this.aim('fore' + side, 'hand' + side, low[0] * s, low[1], low[2]);
  }
}

/** A bicycle, in the rider's own space, the ground at 0 and the feet's place between the wheels (m): what bikes.ts draws and the rider holds on to */
export const BIKE = { wheel: 0.33, back: -0.5, front: 0.6, crank: [0, 0.3, 0], saddle: [0, 0.86, -0.2], bar: [0.25, 1.02, 0.2], /** how long the pedals' arms are, and how far out a foot is */ pedal: 0.16, apart: 0.12 } as const;
/** the pedals go round so often in one LOOP, and once round takes it so far (m) */
export const ROUNDS = 2, GEAR = 4.2;

/** the height of a seat, where nobody says (m), and the mode the whole body is in for a job */
export const SEAT = 0.46;
export const modeOf = (job: string | null | undefined): 'sit' | 'cower' | 'move' => (job === 'sit' ? 'sit' : job === 'duck' ? 'cower' : 'move');

/** the right hand of whoever holds an umbrella, in their own space, for somebody 1.7 m tall: x is their left, z ahead */
export const HOLDS_UP: readonly [number, number, number] = [-0.23, 1.12, 0.2];
export function holdUp(d: Doll): void { const k = (d.rig.m.H + d.rig.m.sole) / 1.7; d.reach('armR', 'foreR', 'handR', new Vector3(HOLDS_UP[0] * k, HOLDS_UP[1] * k, HOLDS_UP[2] * k), new Vector3(-0.35, -1, -0.25)); }

/** bends a solved doll to its work, `t` seconds into it */
export function work(d: Doll, job: Job, t: number): void {
  const w = (t / LOOP) * Math.PI * 2, s = Math.sin;
  switch (job) {
    // (the whole body does these: HeroState's modes 'sit' and 'cower', body.ts)
    case 'sit': case 'duck': return;
    // a pole over the shoulder: one hand holds it, the other swings free
    case 'carry': d.arm('R', [0.34, -0.42, 0.8], [-0.34, 0.86, 0.3]); return;
    // the left tosses the pan, the right turns what is in it
    case 'cook': { const toss = Math.max(0, s(w * 2)) ** 2; d.arm('L', [0.12, -0.9, 0.36 + 0.2 * toss], [-0.1, 0.06 + 0.5 * toss, 1]); d.arm('R', [0.2, -0.82, 0.44 + 0.12 * s(w * 2 + 1)], [-0.28 + 0.2 * Math.cos(w * 2), -0.12 + 0.16 * s(w * 2), 1]); return; }
    // a hand on the counter; the other offers
    case 'sell': { const o = 0.5 + 0.5 * s(w); d.arm('L', [0.22, -0.95, 0.3], [0, -0.32, 1]); d.arm('R', [0.25, -0.85, 0.3 + 0.25 * o], [0.1 + 0.15 * o, -0.15 + 0.5 * o, 1]); return; }
    // claps, and once in a while both arms go up
    case 'watch': { const c = 0.14 * Math.abs(s(w * 3)); for (const side of ['L', 'R'] as const) d.arm(side, [0.18, -0.8, 0.42], [-0.42 + c * 2, 0.42, 0.8]); return; }
    case 'drum': for (const [side, k] of [['L', 0], ['R', Math.PI]] as const) { const h = Math.max(0, s(w * 4 + k)); d.arm(side, [0.3, -0.75 + 0.35 * h, 0.5], [-0.12, -0.15 + 0.85 * h, 1]); } return;
    case 'parcel': d.arm('L', [0.1, -0.75, 0.5], [-0.45, 0.05, 0.9]); d.arm('R', [0.1, -0.75, 0.5], [-0.45, 0.1, 0.9]); return;
    // both fists in the air, one after the other
    case 'cheer': for (const [side, k] of [['L', 0], ['R', 1.2]] as const) { const h = Math.abs(s(w * 2 + k)); d.arm(side, [0.45, 0.1 + 0.6 * h, 0.4], [-0.05, 1, 0.25 - 0.2 * h]); } return;
    // on the saddle, the feet going round with the pedals and the hands on the bar
    case 'ride': {
      const { rig } = d, hip = d.wp[rig.id.thighL], { crank, saddle, bar, pedal, apart } = BIKE;
      d.hips.y += saddle[1] + 0.1 - hip.y; d.hips.z += saddle[2] + 0.02 - hip.z;
      d.solve();
      for (const side of ['L', 'R'] as const) {
        const x = Math.sign(rig.restPos[rig.id['thigh' + side]].x) || 1, a = w * ROUNDS, c = Math.cos(a) * x, z = s(a) * x, drop = 0.07 - 0.05 * c;
        // (the heel comes up behind and the toe points on)
        d.reach('thigh' + side, 'shin' + side, 'foot' + side, new Vector3(x * apart, crank[1] + pedal * c + drop, crank[2] + pedal * z - 0.09), new Vector3(0.12 * x, 0.2, 1));
        d.aim('foot' + side, 'toe' + side, 0.04 * x, -0.45 - 0.2 * z, 1);
        d.reach('arm' + side, 'fore' + side, 'hand' + side, new Vector3(x * bar[0], bar[1] + 0.03, bar[2] - 0.04), new Vector3(0.7 * x, -1, -0.3));
      }
      return;
    }
    // stopped: off the saddle, a foot on the ground on either side of the frame, the hands still on the bar
    case 'astride': {
      const { rig } = d, { saddle, bar } = BIKE;
      d.hips.z += saddle[2] + 0.2 - d.wp[rig.id.thighL].z; d.hips.y -= 0.03; d.hips.x += 0.02 * s(w);
      d.solve();
      for (const side of ['L', 'R'] as const) {
        const x = Math.sign(rig.restPos[rig.id['thigh' + side]].x) || 1;
        d.reach('thigh' + side, 'shin' + side, 'foot' + side, new Vector3(x * 0.25, rig.localPos[rig.id['toe' + side]].y < 0 ? -rig.localPos[rig.id['toe' + side]].y + 0.02 : 0.09, saddle[2] + 0.2), new Vector3(0.1 * x, 0, 1));
        d.aim('foot' + side, 'toe' + side, 0.2 * x, -0.35, 1);
        d.reach('arm' + side, 'fore' + side, 'hand' + side, new Vector3(x * bar[0], bar[1] + 0.03, bar[2] - 0.04), new Vector3(0.7 * x, -1, -0.3));
      }
      return;
    }
    // one arm high, from side to side; the other hand on the rail, or ready to be
    case 'wave': d.arm('R', [0.5, 0.55, 0.35], [0.5 * s(w * 3), 1, 0.12]); d.arm('L', [0.16, -0.88, 0.4], [-0.1, -0.25, 1]); return;
    // there! and a hand to the chest
    case 'point': { const j = 0.05 * s(w * 2); d.arm('R', [0.12, -0.12 + j, 1], [0.02, 0.02 + j, 1]); d.arm('L', [0.15, -0.9, 0.3], [-0.7, 0.45, 0.6]); return; }
    // a cord in both hands, and a pull on it now and then
    case 'kite': { const p = Math.max(0, s(w)) ** 3; d.arm('L', [0.12, -0.7, 0.6], [-0.2, 0.55, 0.8]); d.arm('R', [0.2, -0.45 - 0.35 * p, 0.7 - 0.5 * p], [-0.12, 0.75, 0.65]); return; }
    // on a rail, looking down at it all
    case 'lean': for (const side of ['L', 'R'] as const) d.arm(side, [0.22, -0.72, 0.62], [-0.55, -0.08 + 0.03 * s(w), 0.8]); return;
  }
}
