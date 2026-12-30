// Which anchor the hook takes (Jake, 2026-12-18): the game picks the best one along the hero's heading and
// marks it; one tap fires. Turning the camera changes the pick. The same rule on phone and desktop.
// Pure: the caller hands in the anchors near by and the line test.
import { M } from '../metrics';
import { TAU } from './rng';
import { cellOf, cellsNear, type CellId } from './space';

export interface Vec { x: number; y: number; z: number }
/** a marked hold, and the spot it puts the hero down on: the kit lays both */
export interface Anchor extends Vec {
  id: string; land: Vec; /** which way he looks there (yaw); left out: as he came */ faces?: number; /** m his feet pass over that floor on the way: for a railing at its edge. Left out: M.hookClear */ clears?: number; /** the building it is fixed to, and falls with */ of?: string;
  /** m of rail to spring over on a roof-to-roof crossing, at both ends. */
  rail?: number;
  /** what a tap does here in place of carrying the hero over (a foe is pulled in) */
  take?: () => void;
  /** the hook bites this one from so far away, when that is further than it reaches else (m) */
  reach?: number;
  /** it goes before all others that he could take just now (the next one of a race) */
  first?: boolean;
}

export interface HookAim {
  /** where the rope leaves the hero: range is measured from here */
  eye: Vec;
  /** the hero's heading (yaw: forward is sin, cos) */
  heading: number;
  /** the camera's unit forward */
  view: Vec;
  /** how far the hook reaches now; left out, M.grappleRange */
  reach?: number;
}

/** how badly `a` fits the aim (0 is dead ahead and at hand), or null when the hook cannot take it */
export function hookScore(aim: HookAim, a: Vec & { reach?: number }): number | null {
  const dx = a.x - aim.eye.x, dy = a.y - aim.eye.y, dz = a.z - aim.eye.z;
  const d = Math.hypot(dx, dy, dz);
  if (d < M.grappleMin || d > Math.max(aim.reach ?? M.grappleRange, a.reach ?? 0)) return null;
  const flat = Math.hypot(dx, dz);
  const cosHead = flat > 1e-6 ? (dx * Math.sin(aim.heading) + dz * Math.cos(aim.heading)) / flat : 1;
  const cosView = (dx * aim.view.x + dy * aim.view.y + dz * aim.view.z) / d;
  const least = Math.cos((M.hookAim / 360) * TAU);
  if (cosHead < least && cosView < least) return null;
  // heading is a way over the ground: the steeper the line, the less it says (straight up it says nothing)
  return (M.hookByHeading * (1 - cosHead) * (flat / d) + M.hookByCamera * (1 - cosView)) / 2 + M.hookByDistance * (d / M.grappleRange);
}

/**
 * The anchor the next tap takes: in fire range, its line clear, best by heading, then camera, then distance.
 * `held` is the last pick: it stays until another beats it by M.hookHold, so two even anchors never flicker.
 */
export function pickAnchor(aim: HookAim, near: Iterable<Anchor>, lineClear: (a: Anchor) => boolean, held: Anchor | null = null): Anchor | null {
  const fit: { a: Anchor; s: number }[] = [];
  for (const a of near) {
    const s = hookScore(aim, a);
    if (s !== null) fit.push({ a, s: (a.id === held?.id ? s - M.hookHold : s) - (a.first ? 9 : 0) });
  }
  fit.sort((p, q) => p.s - q.s || (p.a.id < q.a.id ? -1 : 1));
  for (const { a } of fit) if (lineClear(a)) return a;
  return null;
}

/** Anchors by streaming cell: they come and go with it. */
export class AnchorIndex {
  private cells = new Map<CellId, Anchor[]>();

  add(anchors: Iterable<Anchor>): void {
    for (const a of anchors) {
      const id = cellOf(a.x, a.y, a.z), list = this.cells.get(id);
      if (list) list.push(a); else this.cells.set(id, [a]);
    }
  }
  removeCell(id: CellId): void { this.cells.delete(id); }
  removeBuilding(of: string): void { for (const [id, l] of this.cells) if (l.some((a) => a.of === of)) this.cells.set(id, l.filter((a) => a.of !== of)); }

  /** every anchor within r of p */
  near(p: Vec, r: number): Anchor[] {
    const out: Anchor[] = [];
    for (const id of cellsNear(p.x, p.y, p.z, r)) for (const a of this.cells.get(id) ?? []) if (Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) <= r) out.push(a);
    return out;
  }
}
