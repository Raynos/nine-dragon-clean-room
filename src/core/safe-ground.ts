// Open ground: where the Courier may stand, be saved, be loaded and be put back (project/archive/v1/SAVES.md).
// Pure queries against the Rapier world plus a small stuck detector; no three.js, no DOM, so the
// tests run all of it headless.
import RAPIER from '@dimforge/rapier3d-compat';
import { G_PLATFORM, G_WORLD, groups, type Physics } from './physics';
import { BODY_C, M } from '../metrics';
import { CUBE_HALF, CUBE_TOP, type CellId } from './space';
import { NO_PROGRESS, NoProgressWatch, insideMesh, lineClear, overlapsInto, type P3 } from './never-stuck';

const BODY_R = M.bodyRadius;
const BODY_HH = M.bodyHalfHeight;
/** walkable ground must be at most this far under the feet */
export const MAX_DROP = 2.5;
/** steepest walkable ground: what the controller climbs, and 2 degrees for a mesh's rounding */
const MIN_NY = Math.cos(((M.slopeClimb + 2) * Math.PI) / 180);
/** the unstuck search: rings out to this radius */
export const SEARCH_R = 10;
/** the void under the cube: below this nothing is ground */
export const KILL_Y = -12;
/** the sky over the cube: room for an updraft off the Spire's tip */
const TOP_Y = CUBE_TOP + 90;

export interface Spot { x: number; y: number; z: number }
export type SpotFault = 'nan' | 'bounds' | 'buried' | 'no-ground' | 'steep';

const ID = { x: 0, y: 0, z: 0, w: 1 };
const fin = (v: number) => typeof v === 'number' && Number.isFinite(v);

/** inside the cube's walls and between the void and the sky */
export function inBounds(x: number, y: number, z: number): boolean {
  return Math.abs(x) <= CUBE_HALF - 0.4 && Math.abs(z) <= CUBE_HALF - 0.4 && y >= KILL_Y && y <= TOP_Y;
}

/** Anything solid that never moves: the cells' geometry, closed gates. Not platforms, not actors. */
function solids(_phys: Physics) {
  return groups(0xffff, G_WORLD);
}

let shrunk: RAPIER.Capsule | null = null;
let probe: RAPIER.Ball | null = null;

/** Does the Courier's body, standing at feet (x, y, z), overlap a static solid? (a hair lifted, a hair thin, so a floor or a wall touched is not "inside") */
export function bodyBlocked(phys: Physics, x: number, y: number, z: number): boolean {
  shrunk ??= new RAPIER.Capsule(BODY_HH, BODY_R - 0.04);
  return !!phys.world.intersectionWithShape({ x, y: y + BODY_C + 0.06, z }, ID, shrunk, undefined, solids(phys));
}

/** The feet ball: radius FEET_R, FEET_UP over the feet, 5 cm inside the capsule, so touching a solid is real penetration. */
export const FEET_R = 0.2;
export const FEET_UP = 0.25;
let feet: RAPIER.Ball | null = null;
/** The feet are in a solid (the chest maybe not): a sunk step, a slab edge. */
export function feetSunk(phys: Physics, x: number, y: number, z: number): boolean {
  feet ??= new RAPIER.Ball(FEET_R);
  return !!phys.world.intersectionWithShape({ x, y: y + FEET_UP, z }, ID, feet, undefined, solids(phys));
}

/**
 * The body's middle is inside a closed trimesh. Rapier 0.21 sees only a trimesh's skin (a point inside
 * reads as open), so this counts ray crossings, mesh by mesh (never-stuck.ts insideMesh).
 */
export function insideSolidMesh(phys: Physics, x: number, y: number, z: number): RAPIER.Collider | null {
  return insideMesh(RAPIER, phys.world, x, y + 1.0, z, solids(phys));
}

/** Buried for real: a small ball at the feet AND one at the chest both inside solids, or the body inside a closed mesh. */
export function bodyBuried(phys: Physics, x: number, y: number, z: number): boolean {
  probe ??= new RAPIER.Ball(0.18);
  const g = solids(phys);
  return (!!phys.world.intersectionWithShape({ x, y: y + 0.45, z }, ID, probe, undefined, g)
    && !!phys.world.intersectionWithShape({ x, y: y + 1.3, z }, ID, probe, undefined, g))
    || insideSolidMesh(phys, x, y, z) !== null;
}

/** Solid within 0.5 m of the body every way it could turn, at the knees or the chest. */
export function boxedIn(phys: Physics, x: number, y: number, z: number): boolean {
  const d = BODY_R + 0.5;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, sx = Math.sin(a), cz = Math.cos(a);
    if (!phys.cast(x, y + 0.5, z, sx, 0, cz, d, G_WORLD) && !phys.cast(x, y + 1.2, z, sx, 0, cz, d, G_WORLD)) return false;
  }
  return true;
}

// ---------------------------------------------------------------- reach: a rescue never crosses a wall

/** knees and chest: the heights (over the feet) a rescue's way must be clear at */
const REACH_H = [0.6, 1.4];
/** a target this close (m, level) cannot be past a wall: the body needs its radius on both sides of one */
const REACH_NEAR = 0.9;

/** The solids a body with feet at `from` stands in: a way out of them is no wall. */
export function embeddingOf(phys: Physics, from: Spot): Set<number> {
  const s = new Set<number>(), g = solids(phys), r = BODY_R - 0.02;
  overlapsInto(RAPIER, phys.world, from.x, from.y + FEET_UP, from.z, FEET_R, g, s);
  overlapsInto(RAPIER, phys.world, from.x, from.y + BODY_R + 0.08, from.z, r, g, s);
  overlapsInto(RAPIER, phys.world, from.x, from.y + 1.4, from.z, r, g, s);
  const m = insideSolidMesh(phys, from.x, from.y, from.z);
  if (m) s.add(m.handle);
  return s;
}

/** A body at `from` can get to `to` (both feet): nothing solid on the way at the knees or the chest, but what it stands in. */
export function reaches(phys: Physics, from: Spot, to: Spot, skip: ReadonlySet<number>): boolean {
  if (Math.hypot(to.x - from.x, to.z - from.z) <= REACH_NEAR) return true;
  const g = solids(phys);
  for (const h of REACH_H) {
    const a: P3 = { x: from.x, y: from.y + h, z: from.z }, b: P3 = { x: to.x, y: to.y + h, z: to.z };
    if (!lineClear(RAPIER, phys.world, a, b, g, skip)) return false;
  }
  return true;
}

/** The static ground under (x, z) from height y (feet), within MAX_DROP: its height and slope, or null. */
export function groundUnder(phys: Physics, x: number, y: number, z: number, drop = MAX_DROP): { y: number; ny: number } | null {
  const h = phys.cast(x, y + 0.4, z, 0, -1, 0, 0.4 + drop, G_WORLD);
  if (!h) return null;
  return { y: y + 0.4 - h.t, ny: h.ny };
}

/** Is a moving platform (train, lift, car) right under the feet? A spot on one is never "safe": it moves away. */
export function onPlatform(phys: Physics, x: number, y: number, z: number): boolean {
  return !!phys.cast(x, y + 0.4, z, 0, -1, 0, 1.2, G_PLATFORM);
}

/**
 * Why the Courier may not stand at feet (x, y, z), or null when it is open ground: finite, inside the
 * cube, the body clear of every solid (the capsule, the feet ball, the inside of
 * any closed mesh), and walkable ground under the feet within a short drop. The city has no
 * heightfield (every floor is a box or a mesh), so no ground-height test is needed. The query pipeline must be current (Physics.refreshQueries after adding colliders).
 */
export function spotFault(phys: Physics, x: number, y: number, z: number): SpotFault | null {
  if (!fin(x) || !fin(y) || !fin(z)) return 'nan';
  if (!inBounds(x, y, z)) return 'bounds';
  if (bodyBlocked(phys, x, y, z) || feetSunk(phys, x, y, z)) return 'buried';
  const g = groundUnder(phys, x, y, z);
  if (!g) return 'no-ground';
  if (g.ny < MIN_NY) return 'steep';
  if (insideSolidMesh(phys, x, y, z)) return 'buried';
  return null;
}
export function isOpenGround(phys: Physics, x: number, y: number, z: number): boolean {
  return spotFault(phys, x, y, z) === null;
}

/** Drop (x, y, z) onto the ground under it (searching from a little above), or null. */
export function settle(phys: Physics, x: number, y: number, z: number, above = 2.5): Spot | null {
  const h = phys.cast(x, y + above, z, 0, -1, 0, above + MAX_DROP, G_WORLD);
  if (!h || h.t === 0) return null; // the ray started inside a solid
  return { x, y: y + above - h.t, z };
}

/**
 * The nearest open ground to (x, y, z): rings out to `maxR` metres, each candidate settled from a few
 * heights (on top of what grew there, at the same height, a step below). With `from` (a body's feet),
 * only ground that body can reach (reaches). Null when nothing is open.
 */
export function findOpenGround(phys: Physics, x: number, y: number, z: number, maxR = SEARCH_R, minR = 0, from?: Spot): Spot | null {
  if (!fin(x) || !fin(y) || !fin(z)) return null;
  // from a body: only ground it can reach (never through a gate, a wall or into a shell)
  const skip = from ? embeddingOf(phys, from) : null;
  let best: Spot | null = null, bestD = Infinity;
  for (let r = minR; r <= maxR + 1e-6; r += r < 2 ? 0.5 : 1) {
    const n = r === 0 ? 1 : Math.max(8, Math.round((2 * Math.PI * r) / 0.75));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
      for (const above of [0.6, 2.5, 4.5]) {
        const s = settle(phys, cx, y, cz, above);
        if (!s || spotFault(phys, s.x, s.y + 0.02, s.z)) continue;
        const d = Math.hypot(s.x - x, (s.y - y) * 1.5, s.z - z);
        if (d >= bestD) continue;
        if (from && skip && !reaches(phys, from, s, skip)) continue;
        bestD = d; best = { x: s.x, y: s.y + 0.02, z: s.z };
      }
    }
    // a find in this ring beats anything further out
    if (best && bestD <= r + 1.5) return best;
  }
  return best;
}

// ---------------------------------------------------------------- the same spot again

/** a body thin enough to stand wherever he can have come to by himself: at a wall, on the edge of a step, under a beam */
let slim: RAPIER.Capsule | null = null;
const within = (phys: Physics, x: number, y: number, z: number): boolean => { slim ??= new RAPIER.Capsule(0.4, 0.2); return !!phys.world.intersectionWithShape({ x, y: y + 0.95, z }, ID, slim, undefined, solids(phys)) || insideSolidMesh(phys, x, y, z) !== null; };
/** between two tries (m), and how far off the nearest free spot may be */
const TRIES = 0.15, BY = 1.5;
/**
 * Where he stood when he closed the page, for whoever opens it: exactly there, unless he would really stand inside something, or over nothing. Open ground (spotFault) asks for more, and
 * whoever had stopped with his nose at a wall or his heel at a step came back three steps off. Else the nearest free spot on the same floor. Null: there is none beside it
 */
export function sameSpot(phys: Physics, { x, y, z }: P3): Spot | null {
  if (!fin(x) || !fin(y) || !fin(z) || !inBounds(x, y, z)) return null; const under = groundUnder(phys, x, y, z, 0.6); if (under && !within(phys, x, y, z)) return { x, y, z };
  for (let r = under ? TRIES : 0; r <= BY + 1e-6; r += TRIES) {
    let best: Spot | null = null, by = Infinity; const n = r === 0 ? 1 : Math.max(8, Math.round(r * Math.PI * 2 / TRIES));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r, g = groundUnder(phys, cx, y, cz, 1); if (!g || g.ny < MIN_NY || Math.abs(g.y - y) > 1) continue;
      const off = Math.abs(g.y - y); if (off < by && !bodyBlocked(phys, cx, g.y + 0.02, cz) && !within(phys, cx, g.y + 0.02, cz)) { by = off; best = { x: cx, y: g.y + 0.02, z: cz }; }
    }
    if (best) return best;
  }
  return null;
}

// ---------------------------------------------------------------- the stuck detector

export type StuckKind = 'nan' | 'bounds' | 'fallen' | 'buried' | 'wedged' | 'crease' | 'sunk' | 'trapped';

/** One frame of the Courier, as the detector sees it. */
export interface StuckSample {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  grounded: boolean;
  /** the stick / keys are pushing */
  pushing: boolean;
  /** riding, warping, zipping, gliding, dead, in a cutscene: the game owns the position */
  exempt: boolean;
  /** feet and chest both inside a solid (sampled by the runtime; null when not sampled this frame) */
  buried: boolean | null;
}

/** How long a state must last before the Courier is moved (seconds). */
export const STUCK_SEC = 0.5;
const BOUNDS_SEC = 0.6;
/** moved less than this in STUCK_SEC while airborne: held by geometry, not falling */
const STILL_M = 0.06;

/**
 * Watches the Courier frame by frame and names a stuck state once it has lasted long enough:
 * a NaN or infinite position or velocity (at once), outside the cube or under the void (0.6 s),
 * buried in a solid at feet and chest (0.5 s), or airborne yet not moving (0.5 s; "wedged" when
 * the stick pushes, "crease" when it does not: a V-notch holding the capsule up against gravity).
 * Standing still on the ground, or pushing into a wall while grounded, is never stuck.
 */
export class StuckWatch {
  constructor(private readonly bottom = KILL_Y) {}
  private buriedT = 0;
  private stillT = 0;
  private outT = 0;
  private ax = 0; private ay = 0; private az = 0;
  private anchored = false;

  reset(): void {
    this.buriedT = this.stillT = this.outT = 0;
    this.anchored = false;
  }

  update(dt: number, s: StuckSample): StuckKind | null {
    if (![s.x, s.y, s.z, s.vx, s.vy, s.vz].every(fin)) { this.reset(); return 'nan'; }
    if (s.exempt) { this.reset(); return null; }
    if (s.y < this.bottom) { this.reset(); return 'fallen'; }
    // past the cube's walls (a little slack: the Courier may stand right at the edge), or above the sky
    if (Math.abs(s.x) > CUBE_HALF + 1.5 || Math.abs(s.z) > CUBE_HALF + 1.5 || s.y > TOP_Y) {
      this.outT += dt;
      if (this.outT >= BOUNDS_SEC) { this.reset(); return 'bounds'; }
    } else this.outT = 0;

    if (s.buried !== null) this.buriedT = s.buried ? this.buriedT + dt : 0;
    else if (this.buriedT > 0) this.buriedT += dt;
    if (this.buriedT >= STUCK_SEC) { this.reset(); return 'buried'; }

    if (s.grounded) { this.stillT = 0; this.anchored = false; return null; }
    if (!this.anchored) { this.ax = s.x; this.ay = s.y; this.az = s.z; this.anchored = true; this.stillT = 0; return null; }
    this.stillT += dt;
    if (Math.hypot(s.x - this.ax, s.y - this.ay, s.z - this.az) > STILL_M) { this.ax = s.x; this.ay = s.y; this.az = s.z; this.stillT = 0; return null; }
    if (this.stillT >= STUCK_SEC) { const k = s.pushing ? 'wedged' : 'crease'; this.reset(); return k; }
    return null;
  }
}

/** Where a rescue sends the Courier. */
export type RescueVia = 'near' | 'safe' | 'respawn';
export interface RescuePlan { via: RescueVia; spot: Spot | null }

/**
 * The cure for each stuck state: buried / wedged / crease go to the nearest open ground (then the last
 * safe spot, then the respawn); out of bounds and fallen go to the last safe spot (then the respawn);
 * NaN always to the respawn. `spot` is null for the respawn (the runtime resolves its checkpoint).
 */
export function planRescue(phys: Physics, kind: StuckKind, at: Spot, lastSafe: Spot | null, again = false): RescuePlan {
  // (again: the ground the last rescue found did not hold, so straight to the last safe spot)
  if (!again && (kind === 'buried' || kind === 'sunk' || kind === 'wedged' || kind === 'crease' || kind === 'trapped')) {
    const minR = kind === 'buried' || kind === 'sunk' ? 0 : kind === 'trapped' ? 0.8 : 0.5;
    const near = findOpenGround(phys, at.x, at.y, at.z, SEARCH_R, minR, at);
    if (near) return { via: 'near', spot: near };
  }
  const far = !lastSafe || Math.hypot(lastSafe.x - at.x, lastSafe.y - at.y, lastSafe.z - at.z) > 0.5;
  if (kind !== 'nan' && lastSafe && far && isOpenGround(phys, lastSafe.x, lastSafe.y, lastSafe.z)) return { via: 'safe', spot: lastSafe };
  return { via: 'respawn', spot: null };
}

// ---------------------------------------------------------------- the trap watch

/**
 * What the geometry checks cannot see, the no-progress watch does (never-stuck.ts): pushed (or jumping)
 * 1.5 s within 0.2 m and a trap, not a wall (dead pushes 135 degrees apart, or the feet sunk / boxed in; a
 * dead jump alone never is): 'trapped'. And the feet in a solid while going nowhere for 0.5 s: 'sunk'. One push into a
 * wall, a fence, a corner or an NPC never fires: the way back or along is open.
 */
export class TrapWatch {
  readonly np = new NoProgressWatch();
  sunkT = 0;
  private sunk = false;

  reset(p: P3): void { this.np.reset(p); this.sunkT = 0; this.sunk = false; }

  /**
   * One tick. `free`: the Courier moves by themself (not riding, warping, zipping, dead, in a cutscene).
   * (pushX, pushZ): the stick in world space. `probe`: sample the feet ball this tick (the runtime does 10 Hz).
   */
  step(phys: Physics, dt: number, p: P3, free: boolean, pushX: number, pushZ: number, jumped: boolean, falling: boolean, probe = true): 'sunk' | 'trapped' | null {
    const W = this.np;
    W.step(dt, p, free, pushX, pushZ, jumped, falling);
    if (!free) { this.sunkT = 0; this.sunk = false; return null; }
    if (probe) this.sunk = feetSunk(phys, p.x, p.y, p.z);
    this.sunkT = this.sunk ? this.sunkT + dt : 0;
    if (this.sunkT >= STUCK_SEC && W.still >= STUCK_SEC) return 'sunk';
    if (W.held >= NO_PROGRESS.hold && W.trapped(this.sunkT > 0 || boxedIn(phys, p.x, p.y, p.z))) return 'trapped';
    return null;
  }

  /** pushed and going nowhere, or the feet in a solid: this spot is never kept as safe nor saved */
  get suspect(): boolean { return this.np.suspect || this.sunkT > 0; }
}

// ---------------------------------------------------------------- the load spot

export interface CheckpointLike { cell: CellId; x: number; y: number; z: number; id?: string }
export type LoadVia = 'saved' | 'resolved' | 'near' | 'respawn';
export interface LoadSpot<C extends CheckpointLike> { cp: C; via: LoadVia; reason: string }

/**
 * Where a loaded game puts the Courier (project/archive/v1/SAVES.md). A position is trusted only when the save's
 * world stamp matches the cell just built; otherwise (or with no stamp) the progress stays but the
 * Courier starts at the cell's designed respawn. A designed spot (by id) is resolved again in this
 * world. Whatever comes out is then checked: not open ground, the nearest open ground within 10 m,
 * else the respawn. The cell's colliders must be built and the queries refreshed.
 */
export function chooseLoadSpot<C extends CheckpointLike>(
  phys: Physics, saved: C, savedWorld: string | null, stamp: string | null,
  resolve: (cp: C) => C | null, respawn: (cell: CellId) => C,
): LoadSpot<C> {
  let cp: C, via: LoadVia, reason: string;
  if (savedWorld === null || savedWorld !== stamp) {
    cp = respawn(saved.cell); via = 'respawn'; reason = savedWorld === null ? 'no world stamp' : 'world changed';
  } else if (saved.id) {
    const r = resolve(saved);
    cp = r ?? respawn(saved.cell); via = r ? 'resolved' : 'respawn'; reason = r ? `designed spot ${saved.id}` : `unknown spot ${saved.id}`;
  } else {
    cp = saved; via = 'saved'; reason = 'same world';
  }
  const fault = spotFault(phys, cp.x, cp.y, cp.z);
  if (!fault) return { cp, via, reason };
  const near = findOpenGround(phys, cp.x, cp.y, cp.z);
  if (near) return { cp: { ...cp, ...near, id: undefined } as C, via: 'near', reason: `${reason}; spot ${fault}` };
  const rs = respawn(saved.cell);
  if (!spotFault(phys, rs.x, rs.y, rs.z)) return { cp: rs, via: 'respawn', reason: `${reason}; spot ${fault}, nothing open near` };
  const rn = findOpenGround(phys, rs.x, rs.y, rs.z);
  return { cp: rn ? ({ ...rs, ...rn } as C) : rs, via: 'respawn', reason: `${reason}; spot ${fault}, respawn nudged` };
}
