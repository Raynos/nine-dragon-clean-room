// Ways over ground that does not stay as it is (K8): the grid of src/foes/nav.ts for one storey at a time, felt anew when a floor
// has gone or a section has moved. Between two of them it stays what it was, and whoever walks into a hole falls into it.
// Cost: only when it is felt anew (`look`), never in an ordinary tick.
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import { type Box3, GridNav, type Nav, type Way } from '../foes/nav';

export class Ways implements Nav {
  private grid: GridNav | null = null;
  /** how often it was felt */ looks = 0;
  constructor(private readonly phys: Physics) {}
  /** a tick after the ground has changed, or the queries still see the old one */
  look(box: Box3): void { this.grid = new GridNav(this.phys, box); this.looks++; }
  nearest(p: Vec, r?: number): Vec | null { return this.grid?.nearest(p, r) ?? null; }
  path(from: Vec, to: Vec, most?: number): Way[] | null { return (this.grid as Nav | null)?.path(from, to, most) ?? null; }
  lineClear(from: Vec, to: Vec): boolean { return this.grid?.lineClear(from, to) ?? false; }
}
