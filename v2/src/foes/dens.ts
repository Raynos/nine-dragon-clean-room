// Where foes live. A den is a volume, not a circle on a map: walking over a den, or under it, wakes nobody.
// Foes come into the world when the hero is near and go again when the hero is far.
import type { Vec } from '../core/hook';
import type { Fight } from '../combat/fight';
import { FOES, KINDS, type KindId } from './data';
import type { Foe } from './foe';
import type { Box3, Nav } from './nav';

export interface DenFoe { kind: KindId; at: Vec; facing?: number; /** stays up here: a sniper, or one who drops */ perch?: boolean; rare?: boolean; /** the first time it comes running to its place from here */ from?: Vec }
export interface Den {
  id: string; name: string; level: number;
  /** step into this and they come */
  box: Box3;
  foes: readonly DenFoe[];
  /** where a runner runs to, and the friend comes from */
  callAt?: Vec;
  /** the ground its foes keep to, if not the fight's own */
  nav?: Nav;
  /** once cleared, cleared for good */
  once?: boolean;
  /** they come for the hero as soon as they are there, the first time */
  coming?: boolean;
}

const outside = (p: Vec, b: Box3) => Math.hypot(
  Math.max(b.min.x - p.x, 0, p.x - b.max.x), Math.max(b.min.y - p.y, 0, p.y - b.max.y), Math.max(b.min.z - p.z, 0, p.z - b.max.z),
);

export class Dens {
  private live = new Map<string, { den: Den; foes: Foe[]; clearedAt: number; in: boolean }>();
  constructor(private fight: Fight, dens: readonly Den[]) { for (const den of dens) this.add(den); }
  add(den: Den): void { if (!this.live.has(den.id)) this.live.set(den.id, { den, foes: [], clearedAt: -Infinity, in: false }); }
  has(id: string): boolean { return this.live.has(id); }

  tick(): void {
    const f = this.fight, h = f.hero.pos;
    for (const d of this.live.values()) {
      const far = outside(h, d.den.box);
      if (!d.in && far < FOES.spawnFrom && (d.clearedAt === -Infinity || (!d.den.once && f.time - d.clearedAt > FOES.respawn)) && d.den.foes.every((x) => f.ready(x.at))) this.fill(d);
      // the hero is well away, or the ground under one of them has gone with its cell: all of them, till next time
      else if (d.in && ((far > FOES.spawnTo && !d.foes.some((x) => x.awake)) || !d.foes.every((x) => f.ready(x.pos)))) this.empty(d);
      if (!d.in) continue;
      d.foes = d.foes.filter((x) => x.alive);
      if (!d.foes.length) { d.in = false; d.clearedAt = f.time; continue; }
      if (far === 0 && !f.fighter.down) this.wake(d);
    }
  }
  private empty(d: { foes: Foe[]; in: boolean }): void { for (const x of d.foes) this.fight.remove(x); d.foes = []; d.in = false; }
  private fill(d: { den: Den; foes: Foe[]; in: boolean }): void {
    d.in = true;
    let lead = FOES.race.lead;
    for (const x of d.den.foes) {
      const r = KINDS[x.kind].rare, { from } = x;
      x.from = undefined;
      d.foes.push(this.fight.spawn(x.kind, d.den.level, from ?? x.at, { facing: x.facing, perch: x.perch, den: d.den.id, nav: d.den.nav, rare: x.rare ?? (!!r && this.fight.rng.chance(r.chance)) }));
      if (from) { const f = d.foes[d.foes.length - 1]; f.home = { ...x.at }; f.race = { to: x.at, lead }; lead += 3; }
    }
    if (d.den.coming) { d.den.coming = false; this.wake(d); }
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
  reset(): void { for (const d of this.live.values()) { this.empty(d); d.clearedAt = d.den.once && d.clearedAt > -Infinity ? d.clearedAt : -Infinity; } }
  /** inside some den's ground, or within `r` of it, while it is not cleared */
  inside(p: Vec, r = 0): boolean { for (const d of this.live.values()) if (!this.cleared(d.den.id) && outside(p, d.den.box) <= r) return true; return false; }
  /** its ground */
  box(id: string): Box3 | null { return this.live.get(id)?.den.box ?? null; }
  cleared(id: string): boolean { const d = this.live.get(id); return !!d && !d.in && d.clearedAt > -Infinity; }
  of(id: string): readonly Foe[] { return this.live.get(id)?.foes ?? []; }
}
