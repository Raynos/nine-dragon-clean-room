// What is out of the city while he plays: the solids of whatever lies wholly in some boxes. A house that falls while he plays, a roof on which a story has its own stair.
// Cells come and go meanwhile: each that comes in is asked too. Only what went out here comes back from here: others take solids out as well (a red door, a kitchen).
import type { Collider } from '@dimforge/rapier3d-compat';
import type { Physics } from '../../core/physics';
import type { CellId } from '../../core/space';
import { inside, spread, type Box } from './district';

export class Cleared {
  /** by whom */ private readonly by = new Map<string, readonly Box[]>(); private readonly out = new Map<CellId, { first: number | undefined; off: Collider[] }>();
  /** the cells they reach into */ private cells: readonly CellId[] = [];
  constructor(private readonly phys: Physics, private readonly reaches: (boxes: readonly Box[]) => CellId[]) {}
  /** null: it is there again */
  set(id: string, boxes: readonly Box[] | null): void {
    if (boxes) this.by.set(id, boxes); else this.by.delete(id);
    for (const { off } of this.out.values()) for (const c of off) if (c.isValid()) c.setEnabled(true);
    this.out.clear(); this.cells = this.reaches([...this.by.values()].flat()); this.tick();
  }
  /** (a cell that went and came again has new bodies) */
  tick(): void {
    for (const id of this.cells) {
      if (!this.phys.hasCell(id)) { this.out.delete(id); continue; } const bodies = this.phys.bodiesOf(id), was = this.out.get(id); if (was && Object.is(was.first, bodies[0])) continue;
      const off: Collider[] = []; this.out.set(id, { first: bodies[0], off });
      for (const h of bodies) {
        const body = this.phys.world.getRigidBody(h); for (let i = 0; i < body.numColliders(); i++) { const c = body.collider(i), half = c.halfExtents(); if (!half || !c.isEnabled()) continue; const { x, y, z } = c.translation(), s = spread({ x, y, z, hx: half.x, hy: half.y, hz: half.z, rot: c.rotation() }); if ([...this.by.values()].some((all) => all.some((b) => inside(s, b)))) { c.setEnabled(false); off.push(c); } }
      }
    }
  }
}
