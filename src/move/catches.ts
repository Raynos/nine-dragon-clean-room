// What a place has for him beside its solids and its hook points: marked holds to climb by, awnings, signs and nets that
// break a fall, and deep water. And what a fall from anywhere ends on, by the same rules that end it.
import RAPIER from '@dimforge/rapier3d-compat';
import type { Vec } from '../core/hook';
import { G_PLATFORM, G_WORLD, groups, type BoxCol, type Physics } from '../core/physics';
import { M } from '../metrics';
import { landing, throughAwning, type Landing } from './falls';
import { N } from './numbers';

/** an upright face with holds on it: its middle on the wall, the way out of the wall, half its width, and from where to where */
export interface HoldFace { id: string; /** the body of a ride it is on (its handle): that takes him along, and whoever runs the ride moves the face */ on?: number; x: number; z: number; nx: number; nz: number; half: number; y0: number; y1: number; /** m: a wet rope. It gives so much under him each time he takes hold, and then it holds */ slides?: number }
/** awning: also a stall roof. sign: a big one. Both break under a long fall and carry him else. net: takes any fall and holds */
export interface Soft extends BoxCol { id: string; kind: 'awning' | 'sign' | 'net' }
/** Deep enough (N.waterDeep) it takes any fall; else it is ground with water on it. `yaw`: the box is turned so far about its own
 *  middle (rad, as THREE's rotation.y). Stretches of one river may lie over each other at the bends. `outs`: where he climbs out, if not at its nearest side */
export interface Water { id: string; x0: number; x1: number; z0: number; z1: number; yaw?: number; top: number; floor: number; outs?: readonly Vec[] }
/** a place in the world, in the water's own box, before that is turned; and back */
export function intoWater(w: Water, x: number, z: number): { x: number; z: number } {
  if (!w.yaw) return { x, z };
  const mx = (w.x0 + w.x1) / 2, mz = (w.z0 + w.z1) / 2, s = Math.sin(w.yaw), c = Math.cos(w.yaw), dx = x - mx, dz = z - mz;
  return { x: mx + dx * c - dz * s, z: mz + dx * s + dz * c };
}
export function outOfWater(w: Water, x: number, z: number): { x: number; z: number } { return intoWater(w.yaw ? { ...w, yaw: -w.yaw } : w, x, z); }
/** is this over the water, seen from above, or no more than `out` beside it? */
export function overWater(w: Water, x: number, z: number, out = 0): boolean {
  const p = intoWater(w, x, z);
  return p.x > w.x0 - out && p.x < w.x1 + out && p.z > w.z0 - out && p.z < w.z1 + out;
}
/** A moving stair or walkway: whoever stands on it goes from `a` to `b`, the ends of the middle of its top, at `speed` (m/s; N.beltSpeed) */
export interface Belt { id: string; a: Vec; b: Vec; half: number; speed?: number }
export interface CatchGeo { holds?: readonly HoldFace[]; softs?: readonly Soft[]; waters?: readonly Water[]; belts?: readonly Belt[] }

/** where a fall ends */
export interface Ending {
  /** the feet then */
  at: Vec;
  on: 'ground' | 'net' | 'water';
  /** the fall as it is counted there, after what broke it on the way */
  drop: number;
  what: Landing;
  /** seconds from now */
  t: number;
  /** what he goes through on the way */
  through: Soft[];
}

const NO_TURN = { x: 0, y: 0, z: 0, w: 1 };
/** so wide he is when a fall ends: what is further out from his middle he brushes past */
export const BALL = 0.24;
const ball = new RAPIER.Ball(BALL);
/** for a foot put out over an edge: the edge itself must not catch it */
const TOE = 0.04, toe = new RAPIER.Ball(TOE);

export class Catches {
  readonly holds: HoldFace[];
  waters: readonly Water[];
  readonly belts: readonly Belt[];
  readonly softs: { s: Soft; body: RAPIER.RigidBody; broken: boolean }[];
  private readonly byBody = new Map<number, { s: Soft; body: RAPIER.RigidBody; broken: boolean }>();

  constructor(readonly phys: Physics, geo: CatchGeo = {}) {
    this.holds = [...(geo.holds ?? [])];
    this.waters = geo.waters ?? [];
    this.belts = geo.belts ?? [];
    this.softs = (geo.softs ?? []).map((s) => ({ s, body: phys.addStatic([s]), broken: false }));
    for (const x of this.softs) this.byBody.set(x.body.handle, x);
    phys.refreshQueries();
  }

  private readonly named = new Map<string, { s: Soft; body: RAPIER.RigidBody; broken: boolean }[]>(); private readonly gripped = new Map<string, readonly HoldFace[]>();
  /** Marked holds that come with a district or a story, by a name of their own: `loose` takes them out again. Whoever hangs on one then falls (Climber) */
  grips(name: string, faces: readonly HoldFace[]): void { this.loose(name); this.gripped.set(name, faces); this.holds.push(...faces); }
  /** Water that a room brings with it, as long as he is in there: it takes a fall as any other. An empty list takes it out again */
  floods(name: string, waters: readonly Water[]): void { const had = this.flooded.get(name) ?? []; this.waters = [...this.waters.filter((w) => !had.includes(w)), ...waters]; if (waters.length) this.flooded.set(name, waters); else this.flooded.delete(name); }
  private readonly flooded = new Map<string, readonly Water[]>();
  loose(name: string): void { for (const h of this.gripped.get(name) ?? []) this.holds.splice(this.holds.indexOf(h), 1); this.gripped.delete(name); }
  /** What a district brings with it catches him too, as long as that is there; `drop` takes it out again by the same name */
  add(name: string, softs: readonly Soft[]): void {
    this.drop(name); const all = softs.map((s) => ({ s, body: this.phys.addStatic([s]), broken: false }));
    for (const x of all) { this.softs.push(x); this.byBody.set(x.body.handle, x); } this.named.set(name, all); this.phys.refreshQueries();
  }
  drop(name: string): void { for (const _ of this.dropping(name)) { /* all of it now */ } }
  /** net by net (core/breath.ts), for a district he has left far behind: a hundred of them took a picture 45 ms */
  *dropping(name: string): Generator<undefined, void> {
    const all = this.named.get(name); if (!all) return; this.named.delete(name);
    for (const x of all) { this.softs.splice(this.softs.indexOf(x), 1); this.byBody.delete(x.body.handle); this.phys.world.removeRigidBody(x.body); yield; } this.phys.refreshQueries();
  }

  softOf(c: RAPIER.Collider | null | undefined): Soft | null { const b = c?.parent(); return (b && this.byBody.get(b.handle)?.s) || null; }
  breakIt(s: Soft): void {
    const x = this.softs.find((o) => o.s === s);
    if (!x || x.broken) return;
    x.broken = true;
    for (let i = 0; i < x.body.numColliders(); i++) x.body.collider(i).setEnabled(false);
  }
  /** all of them whole again */
  mend(): void {
    for (const x of this.softs) if (x.broken) { x.broken = false; for (let i = 0; i < x.body.numColliders(); i++) x.body.collider(i).setEnabled(true); }
  }

  /** how fast what he stands on takes him along, level (m/s) */
  beltAt(p: Vec): { x: number; z: number } | null {
    for (const b of this.belts) {
      const dx = b.b.x - b.a.x, dy = b.b.y - b.a.y, dz = b.b.z - b.a.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
      const along = (p.x - b.a.x) * ux + (p.z - b.a.z) * uz, side = (p.x - b.a.x) * uz - (p.z - b.a.z) * ux;
      if (along < 0 || along > l || Math.abs(side) > b.half || Math.abs(p.y - (b.a.y + (dy * along) / l)) > 0.45) continue;
      // (uphill the controller turns a level step along the slope, and so shortens it by the square of its cosine)
      const cos = l / Math.hypot(l, dy), v = (b.speed ?? N.beltSpeed) * (dy > 0 ? 1 / cos : cos);
      return { x: ux * v, z: uz * v };
    }
    return null;
  }
  /** the water these feet are over or in: under `top` by no more than its depth */
  water(p: Vec): Water | null {
    // (where two lie over each other, the deep one)
    let shallow: Water | null = null;
    for (const w of this.waters) if (Catches.wets(w, p)) { if (Catches.deep(w)) return w; shallow ??= w; }
    return shallow;
  }
  static wets(w: Water, p: Vec): boolean { return p.y > w.floor - 1 && p.y < w.top + 0.5 && overWater(w, p.x, p.z); }
  static deep(w: Water): boolean { return w.top - w.floor >= N.waterDeep - 1e-6; }

  /** the holds in front of him: near enough to take, at this height */
  holdAt(p: Vec, out: number): HoldFace | null {
    for (const h of this.holds) {
      const dx = p.x - h.x, dz = p.z - h.z, off = dx * h.nx + dz * h.nz, side = dx * h.nz - dz * h.nx;
      if (off > 0 && off < M.bodyRadius + out && Math.abs(side) < h.half && p.y > h.y0 - 0.6 && p.y < h.y1 - 1.4) return h;
    }
    return null;
  }

  /**
   * Where he comes down when nothing saves him: from `p` at `v`, with `drop` metres behind him already. It goes the way he
   * goes, as if he kept this level speed. Null: there is nothing under him for `far` metres.
   */
  foresee(p: Vec, v: Vec, drop: number, far = 520, foot = false): Ending | null {
    const R = foot ? TOE : BALL, shape = foot ? toe : ball;
    const at = { ...p }, vel = { ...v }, through: Soft[] = [];
    let top = p.y + drop, t = 0;
    for (let i = 0; i < 90 && p.y - at.y < far; i++) {
      // short steps while the way still bends, one long one when it is straight
      const straight = vel.y <= -M.freefallCap + 0.5, dt = straight ? 0.6 : 0.1;
      const vy = straight ? vel.y : Math.max(-M.freefallCap, vel.y - (vel.y > 0 ? M.gravityUp : M.gravityDown) * dt);
      const dx = vel.x * dt, dy = ((vel.y + vy) / 2) * dt, dz = vel.z * dt, l = Math.hypot(dx, dy, dz);
      if (l < 1e-6) { vel.y = vy; t += dt; continue; }
      const from = { x: at.x, y: at.y + R + 0.02, z: at.z };
      const hit = this.phys.world.castShape(from, NO_TURN, { x: dx / l, y: dy / l, z: dz / l }, shape, 0, l, false, undefined, groups(0xffff, G_WORLD | G_PLATFORM),
        undefined, undefined, (c) => { const s = this.softOf(c); return !s || !through.includes(s); });
      const k = hit ? Math.max(0, hit.time_of_impact) / l : 1;
      // (water is no solid: he meets its top on the way, or is just under it and does not swim yet)
      const y = at.y + dy * k, wet = this.waters.find((w) => Catches.deep(w) && at.y > w.floor && y <= w.top && overWater(w, at.x + dx * k, at.z + dz * k));
      if (wet) return { at: { x: at.x + dx * k, y: wet.top, z: at.z + dz * k }, on: 'water', drop: 0, what: 'clean', t: t + dt * k, through };
      at.x += dx * k; at.y = y; at.z += dz * k; t += dt * k;
      if (at.y > top) top = at.y;
      if (!hit) { vel.y = vy; continue; }
      vel.y += (vy - vel.y) * k;
      const s = this.softOf(hit.collider), fell = top - at.y;
      if (s?.kind === 'net') return { at, on: 'net', drop: 0, what: 'clean', t, through };
      if (hit.normal1.y > 0.5) {
        if (s && landing(fell) !== 'clean') { through.push(s); top = at.y + throughAwning(fell); vel.y *= N.awningSlows; continue; }
        return { at, on: 'ground', drop: fell, what: landing(fell), t, through };
      }
      // a wall or a ceiling: down along it
      if (hit.normal1.y < -0.3) vel.y = Math.min(0, vel.y); else {
        const n = hit.normal1, into = vel.x * n.x + vel.z * n.z;
        if (into < 0) { vel.x -= n.x * into; vel.z -= n.z * into; }
        at.x += n.x * 0.02; at.z += n.z * 0.02;
      }
    }
    return null;
  }

  /** would he die, stepping off here with his feet at `y`? */
  deadly(x: number, y: number, z: number): boolean {
    const floor = this.phys.cast(x, y + 0.4, z, 0, -1, 0, 3);
    if (floor && floor.t > 1e-3) return false;
    const end = this.foresee({ x, y, z }, { x: 0, y: 0, z: 0 }, 0, N.fallDeadly + 60, true);
    return !end || end.what === 'dead';
  }
  /**
   * A slip from marked holds hurts and never kills: that is for the building to keep, with a ledge, a floor or a net under
   * every climb. The places on these holds where it does not, by the way he falls when his breath is gone.
   */
  badSlips(h: HoldFace): { at: Vec; end: Ending | null }[] {
    const bad: { at: Vec; end: Ending | null }[] = [], off = M.bodyRadius + M.bodySkin + 0.02, room = Math.max(0, h.half - 0.3);
    const top = h.y1 - 1.7, rows = Math.max(1, Math.ceil((top - h.y0) / 1)), across = Math.max(1, Math.ceil(room / 0.8));
    for (let i = 0; i <= rows; i++) for (let j = -across; j <= across; j++) {
      const side = (room * j) / across, at = { x: h.x + h.nz * side + h.nx * off, y: h.y0 + ((top - h.y0) * i) / rows, z: h.z - h.nx * side + h.nz * off };
      const end = this.foresee(at, { x: h.nx * N.slipOut, y: -0.5, z: h.nz * N.slipOut }, 0, N.fallDeadly + 60);
      if (!end || end.what === 'dead') bad.push({ at, end });
    }
    return bad;
  }
}
