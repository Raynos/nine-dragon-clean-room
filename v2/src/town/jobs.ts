// What people's bodies do at work, put over the hero kit's own animation: where the arms go, and the legs of who sits. The
// same poses go over a real body near by and into the figures far off (figures.ts), so a cook is a cook at any distance.
// Everything repeats after LOOP seconds. Nothing here knows who works or where (life.ts).
import { Quaternion, Vector3 } from 'three/webgpu';
import type { Rig } from '../hero/skeleton';

export type Job = 'sit' | 'carry' | 'cook' | 'sell' | 'watch' | 'drum' | 'parcel' | 'lean' | 'kite' | 'cheer' | 'point' | 'duck' | 'wave';
export const JOBS: readonly Job[] = ['sit', 'carry', 'cook', 'sell', 'watch', 'drum', 'parcel', 'lean', 'kite', 'cheer', 'point', 'duck', 'wave'];
/** s */
export const LOOP = 2;

const _q = new Quaternion(), _a = new Vector3(), _b = new Vector3();
/** a skeleton whose pose can be read and bent, in the person's own space: x is their left, y up, z ahead */
export class Doll {
  readonly q: Quaternion[]; readonly hips = new Vector3();
  readonly wq: Quaternion[]; readonly wp: Vector3[];
  constructor(readonly rig: Rig) { const n = rig.names.length; this.q = Array.from({ length: n }, () => new Quaternion()); this.wq = Array.from({ length: n }, () => new Quaternion()); this.wp = Array.from({ length: n }, () => new Vector3()); }
  set(q: readonly Quaternion[], hips: Vector3): void { q.forEach((x, i) => { if (i < this.q.length) this.q[i].copy(x); }); this.hips.copy(hips); }
  solve(): void { for (let i = 0; i < this.q.length; i++) this.one(i); }
  private one(i: number): void {
    const p = this.rig.parent[i];
    if (p < 0) { this.wq[i].copy(this.q[i]); this.wp[i].copy(this.hips); return; }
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
  /** an arm: the upper half that way, the lower half that way; x is out from the body, on either side */
  arm(side: 'L' | 'R', up: readonly [number, number, number], low: readonly [number, number, number]): void {
    const s = Math.sign(this.rig.restPos[this.rig.id['arm' + side]].x) || 1;
    this.aim('arm' + side, 'fore' + side, up[0] * s, up[1], up[2]);
    this.aim('fore' + side, 'hand' + side, low[0] * s, low[1], low[2]);
  }
}

/** the height somebody sits at (m) */
export const SEAT = 0.46;

/** bends a solved doll to its work, `t` seconds into it */
export function work(d: Doll, job: Job, t: number): void {
  const w = (t / LOOP) * Math.PI * 2, s = Math.sin;
  switch (job) {
    case 'sit': {
      const { rig } = d, drop = SEAT + 0.1 - d.wp[rig.id.thighL].y;
      d.hips.y += drop; d.hips.z -= 0.04;
      d.solve();
      for (const side of ['L', 'R'] as const) {
        const x = Math.sign(rig.restPos[rig.id['thigh' + side]].x) || 1;
        d.aim('thigh' + side, 'shin' + side, 0.16 * x, -0.06, 1);
        d.aim('shin' + side, 'foot' + side, 0.02 * x, -1, 0.06);
        d.aim('foot' + side, 'toe' + side, 0.15 * x, -0.12, 1);
        d.arm(side, [0.12, -1, 0.42 + 0.04 * s(w + x)], [-0.1, -0.35 + 0.05 * s(w * 2), 1]);
      }
      return;
    }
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
    // one arm high, from side to side; the other hand on the rail, or ready to be
    case 'wave': d.arm('R', [0.5, 0.55, 0.35], [0.5 * s(w * 3), 1, 0.12]); d.arm('L', [0.16, -0.88, 0.4], [-0.1, -0.25, 1]); return;
    // there! and a hand to the chest
    case 'point': { const j = 0.05 * s(w * 2); d.arm('R', [0.12, -0.12 + j, 1], [0.02, 0.02 + j, 1]); d.arm('L', [0.15, -0.9, 0.3], [-0.7, 0.45, 0.6]); return; }
    // down on bent knees, the arms over the head
    case 'duck': {
      const { rig } = d, long = (a: string, b: string): number => rig.restPos[rig.id[a]].distanceTo(rig.restPos[rig.id[b]]), shake = 0.012 * s(w * 8);
      d.hips.y -= long('thighL', 'shinL') * 0.62 + long('shinL', 'footL') * 0.36; d.hips.z -= 0.08;
      d.solve();
      for (const side of ['L', 'R'] as const) {
        const x = Math.sign(rig.restPos[rig.id['thigh' + side]].x) || 1;
        d.aim('thigh' + side, 'shin' + side, 0.22 * x, -0.38, 0.9); d.aim('shin' + side, 'foot' + side, 0, -0.64, -0.77); d.aim('foot' + side, 'toe' + side, 0.12 * x, -0.25, 1);
        d.arm(side, [0.35, 0.35 + shake, 0.85], [-0.75, 0.6, -0.3 + shake]);
      }
      return;
    }
    // a cord in both hands, and a pull on it now and then
    case 'kite': { const p = Math.max(0, s(w)) ** 3; d.arm('L', [0.12, -0.7, 0.6], [-0.2, 0.55, 0.8]); d.arm('R', [0.2, -0.45 - 0.35 * p, 0.7 - 0.5 * p], [-0.12, 0.75, 0.65]); return; }
    // on a rail, looking down at it all
    case 'lean': for (const side of ['L', 'R'] as const) d.arm(side, [0.22, -0.72, 0.62], [-0.55, -0.08 + 0.03 * s(w), 0.8]); return;
  }
}
