// What the people of the market do when a man comes through their roof: whoever is near throws up their arms and steps back, a few hold on to
// their stall, whoever stands in the aisle runs for it, a child is pulled away, farther off they turn round and stare. After a while they talk again, two and two. Nobody at the same
// time as the next. When the fight comes near they give way, and when the lamps go out nobody moves.
//
//   const s = new Startle(places)      // who stands where; `s.people[i]` is where they are now, and how they stand
//   s.falls(at)                        // now. s.still(true): the lamps are out
//   s.tick(dt, him)                    // sixty times a second
import type { Vec } from '../core/hook';
import { angDiff, hash2 } from '../core/rng';
import type { Pose } from '../crowd/poses';

export interface Place {
  x: number; z: number; /** where they look while nothing is the matter */ face: number;
  /** the stall they stand at: they hold on to it */ holds?: boolean; child?: boolean; /** the child, by its number, whom they pull to themselves */ pulls?: number;
  /** the one they talk to */ with?: number; /** how far they can give way, and where to (m): what is behind them is free there */ back?: readonly [x: number, z: number];
  /** they run, this way, and stay where it ends */ leaves?: readonly (readonly [x: number, z: number])[];
}
export interface Stands { x: number; z: number; vx: number; vz: number; facing: number; pose: Pose | null; look: Vec | null }

export const STARTLE = {
  /** who is nearer than that to where he falls throws up their arms (m) */ near: 9,
  /** the first of them, and the last (s) */ first: 0.12, last: 0.55, /** farther off it takes longer (s for each m) */ slow: 0.07,
  /** the arms stay up (s) */ up: [1.1, 2.6], /** they begin to talk again (s) */ talks: [17, 34],
  /** a step back, and out of the way of a fight (m/s) */ step: 0.95, flees: 1.9, runs: 3.4, /** arms up before they run (s) */ stunned: [0.3, 0.75], /** how near he may come (m), and from where they come back */ room: 2.6, calm: 4.2,
} as const;
const between = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k, EYES = 1.35;
/** what they do with their hands once the arms are down */
const AFTER: readonly Pose[] = ['gasps', 'pressed', 'stares', 'gasps', 'fold', 'pressed'];

export class Startle {
  readonly people: Stands[]; /** s since he fell; -1: not yet */ t = -1; private at: Vec = { x: 0, y: 0, z: 0 }; private frozen = false; private readonly shy: number[]; /** who runs: the point of their way they make for */ private readonly way: number[];
  constructor(readonly places: readonly Place[]) {
    this.people = places.map((p) => ({ x: p.x, z: p.z, vx: 0, vz: 0, facing: p.face, pose: 'listen', look: null })); this.shy = places.map(() => 0); this.way = places.map(() => 0);
    this.people.forEach((s, i) => { s.pose = this.calm(i, 0); });
  }
  /** when that person sees it (s after the fall) */
  sees(i: number): number { const p = this.places[i], d = this.far(p); return STARTLE.first + (STARTLE.last - STARTLE.first) * hash2(i, 21) + Math.max(0, d - STARTLE.near) * STARTLE.slow; }
  /** when they have looked long enough: the two of a pair together, each pair by itself */
  talks(i: number): number { const w = this.places[i].with; return between(STARTLE.talks, hash2(w === undefined ? i : Math.min(i, w), 23)); }
  falls(at: Vec): void { this.at = { ...at }; this.t = 0; this.frozen = false; this.places.forEach((p, i) => { Object.assign(this.people[i], { x: p.x, z: p.z, vx: 0, vz: 0, facing: p.face }); this.shy[i] = this.way[i] = 0; }); }
  /** it is long over: they look at where it was */
  fallen(at: Vec): void { this.falls(at); this.t = STARTLE.talks[0] - 1; this.places.forEach((p, i) => { const [x, z] = p.leaves?.at(-1) ?? this.home(i), s = this.people[i]; this.way[i] = p.leaves?.length ?? 0; s.x = x; s.z = z; s.facing = Math.atan2(at.x - x, at.z - z); }); }
  /** out: nobody moves, and nobody's hands talk. On again: they look first, and go on talking later */
  still(yes: boolean): void {
    if (yes === this.frozen) return; this.frozen = yes; if (!yes) { this.t = STARTLE.talks[0] - 5; return; }
    if (this.t < 0) this.fallen(this.at); this.frozen = true; for (const s of this.people) { s.vx = s.vz = 0; if (s.pose === 'talk' || s.pose === 'startled') s.pose = 'stares'; }
  }

  tick(dt: number, him: Vec): void {
    if (this.frozen) return; if (this.t >= 0) this.t += dt;
    this.people.forEach((s, i) => {
      const p = this.places[i], t = this.t < 0 ? -1 : this.t - this.sees(i), eyes = { x: him.x, y: him.y + EYES, z: him.z }, d = Math.hypot(him.x - s.x, him.z - s.z);
      // (once he has come too near they stay away until he is well off)
      this.shy[i] = d < STARTLE.room ? 1 : d > STARTLE.calm ? Math.max(0, this.shy[i] - dt / 2.5) : this.shy[i]; const shy = this.shy[i] > 0 && t > 0;
      if (p.leaves && t > 0) {
        const to = p.leaves[this.way[i]], go = between(STARTLE.stunned, hash2(i, 31));
        if (to && t > go) {
          const gx = to[0] - s.x, gz = to[1] - s.z, off = Math.hypot(gx, gz), last = this.way[i] === p.leaves.length - 1, v = Math.min(STARTLE.runs * (0.86 + 0.24 * hash2(i, 33)), 1 + 6 * (t - go), last ? 0.5 + off * 3 : 9);
          if (off < (last ? 0.05 : 0.3)) this.way[i]++; else { s.vx = (gx / off) * Math.min(v, off / dt); s.vz = (gz / off) * Math.min(v, off / dt); s.x += s.vx * dt; s.z += s.vz * dt; const turn = angDiff(s.facing, Math.atan2(gx, gz)); s.facing += Math.sign(turn) * Math.min(Math.abs(turn), 11 * dt); }
          s.pose = p.child ? 'child runs' : null; s.look = null; return;
        }
        s.vx = s.vz = 0; s.look = eyes; const turn = angDiff(s.facing, Math.atan2(him.x - s.x, him.z - s.z)); s.facing += Math.sign(turn) * Math.min(Math.abs(turn), 7 * dt);
        s.pose = to || d < STARTLE.room ? 'startled' : hash2(i, 35) < 0.5 ? 'gasps' : Math.sin(this.t * 0.4 + i) > 0 ? 'stares' : 'fold'; return;
      }
      const mother = p.child ? this.places.findIndex((m) => m.pulls === i) : -1, over = this.t >= this.talks(i) && !shy, near = this.far(p) < STARTLE.near;
      // where to: home; a step back from it; or as far as there is room
      const [hx, hz] = t > 0 ? this.home(i, shy ? 1 : over ? 0.4 : 0.55) : [p.x, p.z], gx = hx - s.x, gz = hz - s.z, off = Math.hypot(gx, gz), most = shy || p.child ? STARTLE.flees : over ? 0.6 : STARTLE.step, go = off < 0.02 ? 0 : Math.min(most, off * 5, off / dt);
      s.vx = go ? (gx / off) * go : 0; s.vz = go ? (gz / off) * go : 0; s.x += s.vx * dt; s.z += s.vz * dt;
      if (t <= 0) { s.pose = this.calm(i, this.t); s.look = null; return; }
      const up = between(STARTLE.up, hash2(i, 25)), mate = p.with === undefined ? null : this.people[p.with];
      s.look = over && mate ? (Math.sin(this.t * 0.31 + i) > 0.86 ? eyes : { x: mate.x, y: him.y + EYES, z: mate.z }) : eyes;
      const to = over && mate ? Math.atan2(mate.x - s.x, mate.z - s.z) * 1 : Math.atan2(him.x - s.x, him.z - s.z), turn = angDiff(s.facing, to), quick = (near ? 7 : 2.6) * dt;
      // (two who talk do not stand square to one another)
      const wide = over && mate ? 0.45 : 0.12; if (Math.abs(turn) > wide) s.facing += Math.sign(turn) * Math.min(Math.abs(turn) - wide, quick);
      s.pose = p.pulls !== undefined ? 'shields' : mother >= 0 ? 'pressed'
        : p.holds ? (near && t < 3 + 4 * hash2(i, 37)) || shy || Math.sin(this.t * 0.45 + i * 2.1) > 0.3 ? 'grips' : 'stares' : (near && t < up) || (shy && d < STARTLE.room) ? 'startled'
          : over && mate ? (Math.floor(this.t / 6.5 + (i < p.with! ? 0 : 1)) % 2 ? 'talk' : 'listen') : near ? AFTER[Math.floor(hash2(i, 27) * AFTER.length)] : hash2(i, 29) < 0.4 ? 'points' : 'stares';
    });
  }
  private far(p: { x: number; z: number }): number { return Math.hypot(p.x - this.at.x, p.z - this.at.z); }
  /** where they stand, so much of the way back; a child who is pulled goes to whoever pulls it, on the side it comes from */
  private home(i: number, much = 0.55): readonly [number, number] {
    const p = this.places[i], m = p.child ? this.places.findIndex((q) => q.pulls === i) : -1;
    if (m >= 0) { const [x, z] = this.home(m, much); return [x + Math.sign(p.x - this.places[m].x) * 0.38, z - 0.1]; }
    return p.back ? [p.x + p.back[0] * much, p.z + p.back[1] * much] : [p.x, p.z];
  }
  private calm(i: number, t: number): Pose { const p = this.places[i]; if (p.holds) return 'pot'; if (p.child) return 'listen'; return p.with === undefined ? (['hip', 'behind', 'fold'] as const)[i % 3] : Math.floor(Math.max(0, t) / 6.5 + (i < p.with ? 0 : 1)) % 2 ? 'talk' : 'listen'; }
}
