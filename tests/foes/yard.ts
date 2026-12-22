// A bare floor with the new kinds on it, for their tests.
import type { FightSetup } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import type { BoxCol } from '../../src/core/physics';
import { fieldOf, type Field } from '../../src/foes/field';
import type { Foe } from '../../src/foes/foe';
import { send } from '../../src/foes/kinds';
import { ring, type Ring } from '../combat/ring';

export type Yard = Ring & { field: Field; add(id: string, x: number, z: number, y?: number): Foe; beaten(f: Foe): boolean; to(x: number, z: number): void; at(f: Foe): number };
export async function yard(o: Partial<FightSetup> & { boxes?: BoxCol[]; at?: Vec } = {}): Promise<Yard> {
  const r = await ring({ level: 6, ...o });
  return Object.assign(r, {
    field: fieldOf(r.fight),
    /** the hero stands at 0, 0 on the floor at y 50 and looks along -z */
    add(id: string, x: number, z: number, y = 50) { const f = send(r.fight, id, r.fighter.level, { x, y, z }); f.wake(); return f; },
    beaten: (f: Foe) => !f.alive || f.yielded,
    /** the stick held towards there */
    to(x: number, z: number) {
      const p = r.hero.pos, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1, s = Math.sin(r.look.yaw), c = Math.cos(r.look.yaw);
      r.hand.move.x = l < 0.15 ? 0 : (c * dx - s * dz) / l; r.hand.move.y = l < 0.15 ? 0 : (-s * dx - c * dz) / l;
    },
    at: (f: Foe) => Math.hypot(f.pos.x - r.hero.pos.x, f.pos.z - r.hero.pos.z),
  });
}
