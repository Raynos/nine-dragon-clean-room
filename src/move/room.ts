// Back on his feet after a deadly fall, among men who go on fighting: nobody strikes for a moment, and who stands close takes a step back,
// so that he sees where he is before the first blow comes. On a roof that moves WayBack (cars.ts) asks for it, on fixed ground Back (back.ts).
import type { Mover } from '../actors/mover';
import type { Fight } from '../combat/fight';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { N } from './numbers';

/** who still fights: not beaten, and not hanging on his line */
export const menOf = (fight: Fight | null): Foe[] => fight?.foes.filter((f) => f.alive && !f.gone && !f.yielded && !f.line?.held) ?? [];
export class Room {
  /** seconds they still hold off */
  calm = 0;
  constructor(private readonly hero: Mover) {}
  starts(): void { this.calm = N.roomTime; }
  /** once a tick */
  tick(fight: Fight | null): void {
    if (this.calm <= 0) return;
    const h = this.hero.pos, first = this.calm === N.roomTime; this.calm = Math.max(0, this.calm - M.tick);
    for (const f of menOf(fight)) {
      if (!f.awake || !f.grounded || (f.st !== 'fight' && f.st !== 'attack')) continue;
      const dx = f.pos.x - h.x, dz = f.pos.z - h.z, d = Math.hypot(dx, dz) || 1; if (Math.abs(f.pos.y - h.y) > 1.5) continue;
      if (first || f.act) f.hold(this.calm);
      if (d < N.room && N.roomTime - this.calm < N.roomStep) { f.vel.x = (dx / d) * 2.6; f.vel.z = (dz / d) * 2.6; }
    }
  }
}
