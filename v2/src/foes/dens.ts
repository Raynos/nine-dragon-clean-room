// Where foes live. A den is a volume, not a circle on a map: walking over a den, or under it, wakes nobody.
// Foes come into the world when the hero is near and go again when the hero is far.
import type { Vec } from '../core/hook';
import type { Fight } from '../combat/fight';
import { FOES, KINDS, type KindId } from './data';
import type { Foe } from './foe';
import type { Box3 } from './nav';

export interface DenFoe { kind: KindId; at: Vec; facing?: number; /** stays up here: a sniper, or one who drops */ perch?: boolean; rare?: boolean }
export interface Den {
  id: string; name: string; level: number;
  /** step into this and they come */
  box: Box3;
  foes: readonly DenFoe[];
  /** where a runner runs to, and the friend comes from */
  callAt?: Vec;
}

const outside = (p: Vec, b: Box3) => Math.hypot(
  Math.max(b.min.x - p.x, 0, p.x - b.max.x), Math.max(b.min.y - p.y, 0, p.y - b.max.y), Math.max(b.min.z - p.z, 0, p.z - b.max.z),
);

export class Dens {
  private live = new Map<string, { den: Den; foes: Foe[]; clearedAt: number; in: boolean }>();
  constructor(private fight: Fight, dens: readonly Den[]) { for (const den of dens) this.live.set(den.id, { den, foes: [], clearedAt: -Infinity, in: false }); }

  tick(): void {
    const f = this.fight, h = f.hero.pos;
    for (const d of this.live.values()) {
      const far = outside(h, d.den.box);
      if (!d.in && far < FOES.spawnFrom && f.time - d.clearedAt > FOES.respawn) this.fill(d);
      else if (d.in && far > FOES.spawnTo && !d.foes.some((x) => x.awake)) { for (const x of d.foes) f.remove(x); d.foes = []; d.in = false; }
      if (!d.in) continue;
      d.foes = d.foes.filter((x) => x.alive);
      if (!d.foes.length) { d.in = false; d.clearedAt = f.time; continue; }
      if (far === 0 && !f.fighter.down) this.wake(d);
    }
  }
  private fill(d: { den: Den; foes: Foe[]; in: boolean }): void {
    d.in = true;
    for (const x of d.den.foes) {
      const r = KINDS[x.kind].rare;
      d.foes.push(this.fight.spawn(x.kind, d.den.level, x.at, { facing: x.facing, perch: x.perch, den: d.den.id, rare: x.rare ?? (!!r && this.fight.rng.chance(r.chance)) }));
    }
  }
  private wake(d: { den: Den; foes: Foe[] }): void {
    const asleep = !d.foes.some((x) => x.awake);
    for (const x of d.foes) x.wake();
    if (asleep && d.foes.some((x) => x.awake)) this.fight.emit({ type: 'wake', den: d.den.id });
  }
  /** one of them was hurt: they all know */
  alarm(foe: Foe): void { const d = this.live.get(foe.den); if (d) this.wake(d); else foe.wake(); }
  callAt(foe: Foe): Vec | null { return this.live.get(foe.den)?.den.callAt ?? null; }
  /** a friend joins for this fight */
  join(foe: Foe): void { this.live.get(foe.den)?.foes.push(foe); }
  /** back home after a chase: the friend of a call goes his own way */
  settle(foe: Foe): void { if (!foe.friend) return; const d = this.live.get(foe.den); if (d) d.foes = d.foes.filter((x) => x !== foe); this.fight.remove(foe); }
  /** the hero fell: everyone back where they were, whole */
  reset(): void { for (const d of this.live.values()) { for (const x of d.foes) this.fight.remove(x); d.foes = []; d.in = false; d.clearedAt = -Infinity; } }
  cleared(id: string): boolean { const d = this.live.get(id); return !!d && !d.in && d.clearedAt > -Infinity; }
  of(id: string): readonly Foe[] { return this.live.get(id)?.foes ?? []; }
}
