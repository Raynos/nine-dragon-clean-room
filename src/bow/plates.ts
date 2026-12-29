// One pair of beaten copper plates on a dummy, with the tails in the same
// trough. The numbers here also build the visible target in yard.ts.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { Harness } from '../zone/parts/bow';
import type { Range } from './arc';
import { conducts, type Water } from './current';

export const PLATE = { arm: .64, high: 1.35, radius: .37, front: .115, width: 1.14, depth: .34 };
export const raised = (p: Vec, by: number): Vec => ({ ...p, y: p.y + by });
export function along(p: Vec, yaw: number, out: number, right = 0, up = 0): Vec {
  const dx = Math.sin(yaw), dz = Math.cos(yaw);
  return { x: p.x + dx * out + dz * right, y: p.y + up, z: p.z + dz * out - dx * right };
}
export function facing(p: Vec, to: Vec): number { return Math.atan2(to.x - p.x, to.z - p.z); }
export function direction(a: Vec, b: Vec): Vec {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1;
  return { x: x / d, y: y / d, z: z / d };
}
export interface Yard { at: Vec; yaw: number }

/** Use a real, flat patch of paving in sight of both the smith and the
 * learner. Try both sides of the counter, including a short indoor shot. */
export function yard(fight: Fight, smith: Vec, towards: number): Yard | null {
  const hero = fight.fighter.eye;
  for (const far of [4.9, 3.7, 2.8]) for (const turn of [1.2, -1.2, .75, -.75, 1.65, -1.65, 2.1, -2.1, .32, -.32, 2.6, -2.6, 3.14]) {
    const p = along(smith, towards + turn, far, 0, .85);
    if (Math.hypot(p.x - hero.x, p.z - hero.z) < 2.7) continue;
    const floor = fight.phys.below(p.x, p.y, p.z, 1.55);
    if (!floor || floor.ny < .98) continue;
    const at = raised(p, -floor.t), yaw = facing(at, hero);
    const supported = [-1.09, 0, 1.09].every(x => [-.32, .32].every(z => {
      const q = along(at, yaw, z, x, .08), hit = fight.phys.below(q.x, q.y, q.z, .16);
      return hit && hit.ny > .98 && Math.abs(hit.t - .08) < .035;
    }));
    if (!supported) continue;
    const clear = [-1, 0, 1].every(x => {
      const plate = along(at, yaw, PLATE.front, x, PLATE.high);
      return fight.clear(hero, plate) && fight.clear(raised(smith, 1.3), plate)
        && fight.clear(raised(plate, -.97), raised(plate, .4));
    });
    if (clear && conducts(fight, () => true, along(at, yaw, 0, -.68), along(at, yaw, 0, .68))) return { at, yaw };
  }
  return null;
}

export class Plates implements Range {
  readonly rings: Vec[];
  readonly feet: Vec[];
  readonly wet: Water;
  readonly flash = [0, 0];
  hits = 0;
  shown = false;
  joined = false;
  private closed = false;
  constructor(private readonly fight: Fight, readonly place: Yard, private readonly h: Harness, private readonly soon: () => void) {
    const { at, yaw } = place;
    this.rings = [-1, 1].map(i => along(at, yaw, PLATE.front, i * PLATE.arm, PLATE.high));
    this.feet = this.rings.map(p => ({ ...p, y: at.y }));
    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.wet = p => Math.abs(p.y - at.y) < .1 &&
      Math.abs((p.x - at.x) * c - (p.z - at.z) * s) < PLATE.width &&
      Math.abs((p.x - at.x) * s + (p.z - at.z) * c) < PLATE.depth;
  }

  /** The two bolts use the same flight and target test. Only the student's
   * own charge, after seeing the two contacts, is recorded in the save. */
  demonstrate(from: Vec): void {
    const to = this.rings[0];
    this.fight.shots.fire({ by: 'hero', weapon: 'crossbow', p: from, d: direction(from, to), charged: true,
      far: 9, r: .05, speed: 32, accepts: () => false, target: this.sweep(true, true) });
    this.fight.emit({ type: 'fire', weapon: 'crossbow', charged: true, from, to });
  }
  sweep(charged: boolean, demo = false): ReturnType<Range['sweep']> {
    const { yaw } = this.place, nx = Math.sin(yaw), nz = Math.cos(yaw);
    return (p, d, reach) => {
      if (this.closed) return null;
      const dot = nx * d.x + nz * d.z;
      if (dot > -.01) return null;
      const a = this.rings[0], t = ((a.x - p.x) * nx + (a.z - p.z) * nz) / dot;
      if (t < 0 || t > reach) return null;
      const i = this.rings.findIndex(q => Math.hypot(p.x + d.x * t - q.x, p.y + d.y * t - q.y, p.z + d.z * t - q.z) <= PLATE.radius);
      return i < 0 ? null : { t, hit: () => this.strike(i, charged, demo) };
    };
  }
  private strike(i: number, charged: boolean, demo: boolean): void {
    const { fight, feet, flash } = this, from = feet[i], to = feet[1 - i];
    if (this.closed || !demo && fight.fighter.arc?.range !== this) return;
    flash[i] = 1;
    if (!demo) this.hits++;
    if (!charged || !conducts(fight, this.wet, from, to)) return;
    flash[1 - i] = .92;
    fight.emit({ type: 'arc', from, to });
    if (demo) this.shown = true;
    else if (this.shown && !this.joined) {
      this.joined = true;
      if (!this.h.lesson) { this.h.lesson = true; this.soon(); }
    }
  }
  lend(): void {
    const { arc } = this.fight.fighter;
    if (!arc || this.closed || !this.shown) return;
    arc.range = this;
    arc.reset();
  }
  close(): void {
    this.closed = true;
    const { arc } = this.fight.fighter;
    if (arc?.range === this) { arc.range = null; arc.reset(); }
  }
}
