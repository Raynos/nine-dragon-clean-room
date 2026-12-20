import { bossPlan } from '../combat/boss';
import type { FightEvent } from '../combat/events';
import type { Foe } from '../foes/foe';
import { KINDS, type FamilyId, type Kind, type KindId } from '../foes/data';
import { rewardOf, variantKind, VARIANTS, visitor, type VariantId } from '../foes/variants';
import type { Game } from '../game/game';
import { BASES, type BaseId } from '../game/items';
import { ORDER, type District } from '../ground/atlas';
import { M } from '../metrics';
import { LINE_ID } from '../world/open-rides';
import { districtAt } from './connections';

type Location = District | 'train';
interface Sighting { at: number; location: Location | null; level: number; defeated: number }
export type BestiarySave = Record<string, Sighting>;

interface Profile {
  id: string;
  kind: KindId;
  family: FamilyId;
  name: string;
  zh: string;
  tint: number;
  rank: 'common' | 'elite' | 'rare' | 'boss';
  counter: string;
  moves: readonly string[];
  drop: string | null;
}
export interface BestiaryEntry extends Profile, Sighting { related: readonly { id: string; name: string }[] }

const BOSSES = [
  { id: 'boss:iron-han', quest: 'red-pole', den: 'west-market:han', kind: 'red_pole', location: 'market', level: 3, counter: 'Bait the overhead swing into a suspended weight. Wait for the delayed return before you parry.' },
  { id: 'boss:red-mask', quest: 'the-surgeon', den: 'taiping-ward:mask', kind: 'red_mask', location: 'ward', level: 5, counter: 'Repower the lamps to close ambush routes. Parry as the blind-side cut lands to crack the mask.' },
  { id: 'boss:neon-hawk', quest: 'hawk', den: 'dragon-vein:hawk', kind: 'neon_hawk', location: 'vein', level: 6, counter: 'Break the rifle’s sight line behind a pipe. Use the updraft to reach his landings and parry his close cuts.' },
] as const;

const profiles = new Map<string, Profile>();
function profile(id: string, kind: Kind & { id: KindId }, rank: Profile['rank'], drop: string | null = null): Profile {
  return { id, kind: kind.id, family: kind.family, name: kind.name, zh: kind.zh, tint: kind.tint, rank, counter: kind.asks, moves: kind.attacks.map((a) => a.name), drop };
}
for (const base of Object.values(KINDS)) {
  profiles.set(base.id, profile(base.id, base, base.elite ? 'elite' : 'common'));
  const rare = base.rare;
  if (rare) profiles.set(`rare:${base.id}`, profile(`rare:${base.id}`, { ...base, ...rare, attacks: [rare.move, ...base.attacks] }, 'rare'));
}
for (const id of Object.keys(VARIANTS) as VariantId[]) {
  const kind = variantKind(id), reward = rewardOf(id);
  const drop = reward && Object.hasOwn(BASES, reward) ? BASES[reward as BaseId].name : null;
  profiles.set(id, profile(id, kind, visitor(id) ? 'rare' : kind.elite ? 'elite' : 'common', drop));
}
for (const b of BOSSES) {
  const kind = KINDS[b.kind], boss = bossPlan(b.kind, b.den)!;
  const moves = [...new Set(boss.parts.flatMap((p) => p.attacks.map((a) => a.name)))];
  profiles.set(b.id, { ...profile(b.id, kind, 'boss'), name: boss.name, counter: b.counter, moves });
}

export function readBestiary(raw: unknown, seconds: number): BestiarySave {
  const save: BestiarySave = {};
  if (!raw || typeof raw !== 'object') return save;
  const saved = raw as Record<string, Partial<Sighting> | null>;
  for (const id of profiles.keys()) {
    const s = saved[id];
    if (!s || typeof s.at !== 'number' || !Number.isFinite(s.at) || s.at < 0 || typeof s.level !== 'number' || !Number.isInteger(s.level)) continue;
    const location = s.location === 'train' || ORDER.some((d) => d === s.location) ? s.location! : null;
    const defeated = typeof s.defeated === 'number' && Number.isInteger(s.defeated) ? Math.max(0, Math.min(9999, s.defeated)) : 0;
    save[id] = { at: Math.min(seconds, s.at), level: Math.max(1, Math.min(6, s.level)), defeated, location };
  }
  return save;
}

/** A record of hostile bodies the Courier actually discovers or faces. */
export class Bestiary {
  private readonly save: BestiarySave;
  private readonly ended = new WeakSet<Foe>();
  private next = 0;

  constructor(private readonly g: Game) {
    this.save = g.save.bestiary = readBestiary(g.save.bestiary, g.save.seconds);
    for (const r of g.chapter?.hunts.reports ?? []) {
      const id = r.id.replaceAll('-', '_');
      if (!profiles.has(id)) continue;
      const older = this.save[id];
      if (older) { if (r.rewarded) older.defeated = Math.max(1, older.defeated); }
      else this.save[id] = { at: 0, location: r.district, level: Math.max(2, ORDER.indexOf(r.district) + 1), defeated: Number(r.rewarded) };
    }
    for (const b of BOSSES) if (g.log.isDone(b.quest)) {
      const seen = this.save[b.id];
      if (seen) seen.defeated = Math.max(1, seen.defeated);
      else this.save[b.id] = { at: 0, location: b.location, level: b.level, defeated: 1 };
    }
    g.fight.on((e) => this.fought(e));
  }

  get entries(): BestiaryEntry[] {
    const notes = Object.entries(this.save).map(([id, s]) => ({ ...profiles.get(id)!, ...s }));
    return notes.sort((a, b) => b.at - a.at || a.name.localeCompare(b.name)).map((s) => ({
      ...s, related: notes.filter((r) => r.kind === s.kind && r.id !== s.id).map((r) => ({ id: r.id, name: r.name })),
    }));
  }

  tick(): void {
    if ((this.next -= M.tick) > 0) return;
    this.next = .37;
    const { fight, hero, framed } = this.g;
    if (framed || fight.fighter.down) return;
    for (const f of fight.foes) {
      if (!f.open || f.sparring || !fight.ready(f.pos) || !fight.inView(f) || fight.hidden(f)) continue;
      if (Math.hypot(f.pos.x - hero.pos.x, f.pos.y - hero.pos.y, f.pos.z - hero.pos.z) < 16 && fight.clear(fight.fighter.eye, f.chest)) this.note(f);
    }
  }

  private fought(e: FightEvent): void {
    switch (e.type) {
      case 'tell': this.note(e.tell.foe); break;
      case 'hit': this.note(e.hit.foe); break;
      case 'kill': if (e.credited) this.note(e.foe, true); break;
      case 'boss_yield': this.note(e.foe, true); break;
    }
  }

  private note(f: Foe, defeat = false): void {
    if (f.sparring) return;
    const id = (f.boss && BOSSES.find((b) => b.den === f.den)?.id) || f.variant || (f.rare ? `rare:${f.kind.id}` : f.kind.id);
    if (!profiles.has(id)) return;
    const previous = this.save[id], location = this.g.rides.carrying?.spec.id === LINE_ID ? 'train' : districtAt(f.pos) ?? districtAt(f.home) ?? previous?.location ?? null;
    const won = defeat && !this.ended.has(f);
    if (won) this.ended.add(f);
    const defeated = f.boss ? Math.max(previous?.defeated ?? 0, Number(won)) : Math.min(9999, (previous?.defeated ?? 0) + Number(won));
    this.save[id] = { at: Math.floor(this.g.save.seconds), level: f.level, location, defeated };
  }
}
