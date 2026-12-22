// Two swords that meet. A clip (hero/anim/blows.ts) aims at a man at some distance, never at another blade: played against each
// other two of them miss by a hand or go through each other. Here two bodies share one clock, and in the tenth of a second
// before they touch, shoulder and wrist of both turn as far as it takes for steel to be on steel in the very picture of the hit.
//
// It knows no fight and no scene: whoever has the clock says how late it is, and is told when they touch, and where.
import { Quaternion, Vector3 } from 'three';
import type { Hero } from '../hero/hero';
import type { HeroState } from '../hero/state';

/** one of the two: his body, how he stands, and his clip, with how long it winds up, goes on after the hit, and rests (s) */
export interface Fencer { hero: Hero; st: HeroState; clip: string; parts: readonly [number, number, number] }

/** the most that wrist and shoulder may turn for it (rad): any more and the clip is the wrong one, and it shows */
export const WRIST = (8 * Math.PI) / 180, SHOULDER = (15 * Math.PI) / 180;
/** steel is on steel for so long, both of them still (s): so a picture of it is there however few there are in a second */
export const STICK = 0.07;
/** the turn comes in over so long before the hit, and goes out over so long after it (s) */
const IN = 0.1, OUT = 0.22;
/** the blade that can be met: from here to there, up from the grip (m, for a body 1.75 m tall) */
const STEEL = [0.14, 0.8] as const;
/** flat on flat, the two middles are so far from each other (m) */
export const THICK = 0.012;
const JOINTS = [['armR', SHOULDER], ['handR', WRIST]] as const;

/** where two blades are nearest to each other */
export interface Touch { a: Vector3; b: Vector3; /** m */ gap: number; /** how far along each, 0 at the guard to 1 at the point */ on: [number, number] }
export function nearest(a0: Vector3, a1: Vector3, b0: Vector3, b1: Vector3): Touch {
  const u = a1.clone().sub(a0), v = b1.clone().sub(b0), w = a0.clone().sub(b0), a = u.dot(u), b = u.dot(v), c = v.dot(v), d = u.dot(w), e = v.dot(w), n = a * c - b * b, lim = (x: number) => Math.max(0, Math.min(1, x));
  let s = n > 1e-9 ? lim((b * e - c * d) / n) : 0, t = lim((b * s + e) / c);
  s = lim((b * t - d) / a); t = lim((b * s + e) / c);
  const p = a0.clone().addScaledVector(u, s), q = b0.clone().addScaledVector(v, t);
  return { a: p, b: q, gap: p.distanceTo(q), on: [s, t] };
}

type Turn = Record<'armR' | 'handR', Quaternion>;
const none = (): Turn => ({ armR: new Quaternion(), handR: new Quaternion() });
const angle = (q: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(q.w)));
const SAME = new Quaternion();

/** Two bodies as they are posed now: shoulders and wrists turn, no farther than they may, until steel is on steel. After both have been updated */
export function meet(a: Hero, b: Hero): Touch {
  const both = [a, b] as const, steel = (h: Hero): [Vector3, Vector3] => { const m = h.sockets.gripR.matrixWorld, k = h.body.s; return [new Vector3(0, STEEL[0] * k, 0).applyMatrix4(m), new Vector3(0, STEEL[1] * k, 0).applyMatrix4(m)]; };
  const joint = new Vector3(), q = new Quaternion(), p = new Quaternion(), own = both.map((h) => JOINTS.map(([j]) => h.bones[h.rig.id[j]].quaternion.clone()));
  for (const h of both) h.group.updateMatrixWorld(true);
  for (let n = 0; n < 16; n++) for (const [i, [j, most]] of JOINTS.entries()) {
    const near = nearest(...steel(a), ...steel(b)); if (near.gap <= THICK) return near;
    const way = near.b.clone().sub(near.a).multiplyScalar(0.5 * (1 - THICK / near.gap));
    both.forEach((h, k) => {
      const bone = h.bones[h.rig.id[j]], at = k ? near.b : near.a; joint.setFromMatrixPosition(bone.matrixWorld);
      const was = at.clone().sub(joint), to = was.clone().addScaledVector(way, k ? -1 : 1); q.setFromUnitVectors(was.normalize(), to.normalize());
      bone.parent!.getWorldQuaternion(p); bone.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p));
      const big = bone.quaternion.angleTo(own[k][i]); if (big > most) bone.quaternion.copy(own[k][i].clone().slerp(bone.quaternion, most / big));
      h.group.updateMatrixWorld(true);
    });
  }
  return nearest(...steel(a), ...steel(b));
}

export class Clash {
  private turns: [Turn, Turn] = [none(), none()];
  private readonly own: [Turn, Turn] = [none(), none()];
  private told = false;
  /** the last picture's: where the blades were nearest */
  touch: Touch | null = null;

  /** @param at when they touch, on the clock that `show` is given (s) */
  constructor(readonly a: Fencer, readonly b: Fencer, readonly at: number, private readonly hit: (where: Vector3, how: Touch) => void = () => {}) { this.rehearse(); }

  /** where in his clip he is: both are at the hit (1) at `at`, and stay there while steel is on steel */
  phase(f: Fencer, t: number): number {
    const [wind, strike, rest] = f.parts, n = t - this.at;
    if (n < 0) return Math.max(0, 1 + n / wind);
    if (n <= STICK) return 1;
    const m = n - STICK;
    return m < strike ? 1 + m / strike : Math.min(3, 2 + (m - strike) / rest);
  }
  /** how much of the turn there is (0 to 1) */
  share(t: number): number {
    const n = t - this.at, k = n < 0 ? 1 + n / IN : n <= STICK ? 1 : 1 - (n - STICK) / OUT;
    return k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  }
  get length(): number { return this.at + STICK + Math.max(...[this.a, this.b].map((f) => f.parts[1] + f.parts[2])); }

  /** Played through once, unseen, up to the hit: so it is known beforehand how far each has to turn. */
  private rehearse(): void {
    const dt = 1 / 120;
    for (let t = Math.min(0, this.at - 1); t < this.at + 1e-9; t += dt) this.pose(t, dt);
    this.pose(this.at, 0);
    this.turns = this.solve([none(), none()]);
    for (let i = 0; i < 60; i++) this.pose(0, 1 / 60);
  }
  private pose(t: number, dt: number): void {
    for (const f of [this.a, this.b]) { f.st.clip = { name: f.clip, u: this.phase(f, t) }; f.hero.update(dt, f.st); }
  }
  /** the steel of his blade, in the world */
  blade(f: Fencer): [Vector3, Vector3] {
    const m = f.hero.sockets.gripR.matrixWorld, k = f.hero.body.s;
    return [new Vector3(0, STEEL[0] * k, 0).applyMatrix4(m), new Vector3(0, STEEL[1] * k, 0).applyMatrix4(m)];
  }
  /** Shoulder first and the wrist for what is left, a little of each at a time, until the blades touch or neither may turn any further. */
  private solve(from: [Turn, Turn]): [Turn, Turn] {
    const both = [this.a, this.b] as const, turns = from.map((t) => ({ armR: t.armR.clone(), handR: t.handR.clone() })) as [Turn, Turn];
    const base = both.map((f) => ({ armR: this.bone(f, 'armR').quaternion.clone(), handR: this.bone(f, 'handR').quaternion.clone() }));
    const put = (): void => both.forEach((f, i) => { for (const [j] of JOINTS) this.bone(f, j).quaternion.copy(turns[i][j]).multiply(base[i][j]); f.hero.group.updateMatrixWorld(true); });
    put();
    const joint = new Vector3(), was = new Vector3(), to = new Vector3(), q = new Quaternion(), p = new Quaternion();
    for (let n = 0; n < 24; n++) for (const [j, most] of JOINTS) {
      const near = nearest(...this.blade(both[0]), ...this.blade(both[1]));
      if (near.gap <= THICK) break;
      // (each of them goes half of the way)
      const way = near.b.clone().sub(near.a).multiplyScalar(0.5 * (1 - THICK / near.gap));
      both.forEach((f, i) => {
        const bone = this.bone(f, j), at = i ? near.b : near.a;
        joint.setFromMatrixPosition(bone.matrixWorld); was.copy(at).sub(joint); to.copy(was).addScaledVector(way, i ? -1 : 1);
        q.setFromUnitVectors(was.normalize(), to.normalize());
        // (the world's turn, as the bone it hangs on sees it)
        bone.parent!.getWorldQuaternion(p); q.premultiply(p.clone().invert()).multiply(p);
        turns[i][j].premultiply(q);
        const big = angle(turns[i][j]); if (big > most) turns[i][j].copy(new Quaternion().slerp(turns[i][j], most / big));
      });
      put();
    }
    both.forEach((f, i) => { for (const [j] of JOINTS) this.bone(f, j).quaternion.copy(base[i][j]); });
    return turns;
  }
  private bone(f: Fencer, name: 'armR' | 'handR') { return f.hero.bones[f.hero.rig.id[name]]; }

  /** One picture: how late it is, and how long since the last. Never goes back. */
  show(t: number, dt: number): void {
    this.pose(t, dt);
    const k = this.share(t), now = t >= this.at && t <= this.at + STICK;
    // (bodies breathe: what is left of the gap in the picture of the hit is closed from what the rehearsal found)
    const turns = now ? this.solve(this.turns) : this.turns;
    [this.a, this.b].forEach((f, i) => {
      for (const [j] of JOINTS) { this.own[i][j].slerpQuaternions(SAME, turns[i][j], k); this.bone(f, j).quaternion.premultiply(this.own[i][j]); }
      f.hero.group.updateMatrixWorld(true);
    });
    if (now) this.turns = turns;
    this.touch = nearest(...this.blade(this.a), ...this.blade(this.b));
    if (t >= this.at && !this.told) { this.told = true; this.hit(this.touch.a.clone().lerp(this.touch.b, 0.5), this.touch); }
  }
  /** how far his shoulder and his wrist are turned in this picture (rad) */
  turned(which: 0 | 1): { shoulder: number; wrist: number } { return { shoulder: angle(this.own[which].armR), wrist: angle(this.own[which].handR) }; }
}
