import type { FightEvent } from '../combat/events';
import type { Vec } from '../core/hook';
import type { KindId } from '../foes/data';
import type { DenFoe } from '../foes/dens';
import { VARIANTS, type VariantId } from '../foes/variants';
import type { Game } from '../game/game';
import type { RewardId } from '../game/items';
import { ORDER, point, role, type District } from '../ground/atlas';
import type { PersonId } from '../quests/people';
import type { Offer } from './chapter';
import { districtOpen } from './connections';
import { placeWave, THREAD } from './encounters';

type Region = Exclude<District, 'square'>;
type Guard = KindId | Pick<DenFoe, 'kind' | 'variant' | 'perch' | 'rare'>;
interface Camp {
  name: string;
  guards: readonly Guard[];
  pin?: string;
}
interface Ground {
  camps: readonly [Camp, Camp, Camp];
  elite: VariantId;
  rare: { id: RewardId; variant: VariantId; sites: number };
  resident: PersonId;
}

const sniper = { kind: 'visor_gunner', variant: 'sniper', perch: true } as const;
const grenadier = { kind: 'visor_gunner', variant: 'grenadier' } as const;
const GROUNDS: Record<Region, Ground> = {
  station: {
    camps: [
      { name: 'Parcels at the Freight Hall', guards: ['cleaver_boy', 'toll_shooter', 'rope_dart'] },
      { name: 'Signal Balcony', guards: ['cleaver_boy', 'painted_knife', 'toll_shooter'] },
      { name: 'Maintenance Pit', guards: ['cleaver_boy', 'cleaver_boy', 'rope_dart'] },
    ],
    elite: 'rail_captain', rare: { id: 'night-porter', variant: 'night_porter', sites: 2 }, resident: 'pang',
  },
  market: {
    camps: [
      { name: 'Car Deck below the fish tanks', guards: ['cleaver_boy', 'painted_knife', 'rope_dart'] },
      { name: 'Hanging Scales', pin: 'scales', guards: ['painted_knife', 'lantern_smoker', 'cleaver_boy', 'cleaver_boy'] },
      { name: 'Awning Walk', guards: ['lookout', 'painted_knife', 'rope_dart'] },
    ],
    elite: 'brass_butcher', rare: { id: 'glass-eel', variant: 'glass_eel', sites: 3 }, resident: 'ling',
  },
  steps: {
    camps: [
      { name: 'Bottom Bridge House', guards: ['red_pole', 'cleaver_boy', 'toll_shooter'] },
      { name: 'Freight Turn', guards: ['visor_blade', 'visor_gunner', 'lookout', grenadier] },
      { name: 'Upper Barricade', guards: ['painted_knife', 'rope_dart', 'lantern_smoker'] },
    ],
    elite: 'stair_marshal', rare: { id: 'bell-runner', variant: 'bell_runner', sites: 2 }, resident: 'fei',
  },
  ward: {
    camps: [
      { name: 'Laundry Deck', guards: ['visor_blade', 'visor_gunner', 'rope_dart'] },
      { name: 'Pump Court', guards: ['lantern_smoker', 'visor_gunner', 'visor_blade', 'hopper'] },
      { name: 'Theatre Store', guards: [sniper, 'painted_knife', 'lookout', 'visor_blade'] },
    ],
    elite: 'masked_orderly', rare: { id: 'pale-sister', variant: 'pale_sister', sites: 2 }, resident: 'fong',
  },
  vein: {
    camps: [
      { name: 'Condensers behind Pipe Gate', guards: ['visor_blade', 'visor_gunner', 'red_pole'] },
      { name: 'Valve Floor', pin: 'return-line', guards: ['visor_blade', 'visor_gunner', grenadier, 'red_pole', 'lookout'] },
      { name: 'Trunk Span', guards: ['hopper', 'visor_blade', sniper, grenadier] },
    ],
    elite: 'pressure_chief', rare: { id: 'blue-rupture', variant: 'blue_rupture', sites: 3 }, resident: 'ma',
  },
};
const REGIONS = ORDER.filter((d): d is Region => d !== 'square');
const IDS = ORDER.flatMap((district) => [`${district}-den-1`, `${district}-den-2`, `${district}-den-3`, `${district}-elite`]);
const RETURN = [65, 75, 85];
const ROUND = 120, VISIT = 65;
const range = (sites: number) => Array.from({ length: sites }, (_, i) => i);
const seen = (id: string, i: number) => `${id}-seen-${i + 1}`;
const siteKey = (district: Region, i: number) => `${district}-rare-${i + 1}`;
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const HUNT_FLAGS: readonly string[] = REGIONS.flatMap((d) => range(GROUNDS[d].rare.sites).map((i) => seen(GROUNDS[d].rare.id, i)));

export interface HuntSave {
  /** Earliest game time at which a cleared camp can return. */
  returnAt: Record<string, number>;
  /** Defeated visitors stay away for the rest of this round. */
  defeated: Record<string, number>;
}
export function readHunts(value: unknown, seconds: number): HuntSave {
  const returnAt: Record<string, number> = {};
  const raw = value && typeof value === 'object' && 'returnAt' in value ? value.returnAt : null;
  if (raw && typeof raw === 'object') for (const id of IDS) {
    const when = (raw as Record<string, unknown>)[id];
    if (typeof when === 'number' && Number.isFinite(when) && when >= 0) returnAt[id] = Math.min(when, seconds + 90);
  }
  const defeated: Record<string, number> = {};
  const visitors = value && typeof value === 'object' && 'defeated' in value ? value.defeated : null;
  if (visitors && typeof visitors === 'object') for (const district of REGIONS) {
    const id = GROUNDS[district].rare.id, round = (visitors as Record<string, unknown>)[id];
    if (typeof round === 'number' && Number.isInteger(round) && round >= 0 && round <= windowAt(district, seconds).round) defeated[id] = round;
  }
  return { returnAt, defeated };
}

interface Visit { round: number; site: number; at: Vec; bypass: Vec | null }
interface Post { id: string; name: string; level: number; at: Vec; elite: boolean }
interface Report { id: string; name: string; counter: string; district: District; sightings: string[]; rewarded: boolean }

const clock = (d: Region, seconds: number) => seconds + ORDER.indexOf(d) * 13;
const windowAt = (d: Region, seconds: number) => {
  const time = clock(d, seconds), round = Math.floor(time / ROUND);
  return { round, site: round % GROUNDS[d].rare.sites, present: time % ROUND < VISIT };
};

export class Hunts {
  private readonly save: HuntSave;
  private readonly districts = new Set<District>();
  private readonly visits = new Map<Region, Visit>();
  private readonly posts: Post[] = [];

  constructor(private readonly g: Game) {
    this.save = readHunts(g.save.hunts, g.save.seconds);
    g.save.hunts = this.save;
    this.tick();
    g.fight.on((e) => this.fought(e));
  }

  get reports(): Report[] {
    const { log } = this.g, reports: Report[] = [];
    if (log.flag('thread-seen')) reports.push({
      id: THREAD, name: VARIANTS.red_thread.name, counter: VARIANTS.red_thread.asks, district: 'square',
      sightings: [point('square-rare-1').name], rewarded: this.g.save.gear.rewards.includes(THREAD),
    });
    for (const district of REGIONS) {
      const { id, variant, sites } = GROUNDS[district].rare;
      const sightings = range(sites).filter((i) => log.flag(seen(id, i))).map((i) => point(siteKey(district, i)).name);
      if (!sightings.length) continue;
      reports.push({ id, name: VARIANTS[variant].name, counter: VARIANTS[variant].asks, district, sightings, rewarded: this.g.save.gear.rewards.includes(id) });
    }
    return reports;
  }
  get bypass(): Vec | null { return this.visits.get('vein')?.bypass ?? null; }
  campAt(id: string): Vec | null { return this.posts.find((p) => p.id === id)?.at ?? null; }

  tick(): void {
    const { g } = this, { dens } = g.fight;
    this.openGrounds();
    for (const id of IDS) {
      const left = dens.returnIn(id);
      if (left !== null) this.save.returnAt[id] = g.save.seconds + left;
      else if (dens.has(id)) delete this.save.returnAt[id];
    }
    for (const d of REGIONS) if (this.districts.has(d)) this.visit(d);
  }

  /** Current information for the resident, with the last visit recorded separately in the log. */
  report(d: Region): string {
    const { id, variant } = GROUNDS[d].rare, { name } = VARIANTS[variant], v = this.visits.get(d);
    const level = Math.min(6, ORDER.indexOf(d) + 1);
    if (v && !this.g.fight.dens.cleared(id)) return `${name} · Lv ${level} Rare · ${point(siteKey(d, v.site)).name}`;
    const untilReturn = Math.ceil(ROUND - clock(d, this.g.save.seconds) % ROUND);
    return `${name} · Away · Next visit in ${untilReturn} s`;
  }

  offer(add: Offer): void {
    const { g } = this, { dens, fighter } = g.fight, bypass = this.bypass;
    if (fighter.down) return;
    const rupture = dens.of('blue-rupture')[0];
    if (bypass && rupture?.act?.a.id === 'freeze' && rupture.act.t <= 1.5) {
      add(bypass, 1.9, 'Open the pressure bypass', () => { rupture.vent(); });
    }
    if (g.fight.fighting || g.riding) return;
    for (const post of this.posts) {
      if (dens.cleared(post.id) || !dens.of(post.id).some((f) => f.alive && !f.awake)) continue;
      add(post.at, 3.1, `Challenge ${post.name} · Lv ${post.level}${post.elite ? ' Elite' : ''}`, () => dens.engage(post.id), { small: true });
    }
    for (const d of REGIONS) {
      if (!this.districts.has(d)) continue;
      const { rare, resident } = GROUNDS[d], { name, asks } = VARIANTS[rare.variant], foe = dens.of(rare.id)[0];
      if (foe?.alive && !foe.awake) add(foe.pos, 4, `Challenge ${name} · Lv ${foe.level} Rare`, () => {
        g.say(asks, 5);
        dens.engage(rare.id);
      });
      if (!g.wants(resident)) add(g.folk.of(resident).pos, 2.6, `Ask about ${name}`, () => g.say(this.report(d), 5), { small: true });
    }
  }

  private openGrounds(): void {
    for (const district of ORDER) {
      if (this.districts.has(district) || !districtOpen(district, this.g.log.save.flags)) continue;
      this.districts.add(district);
      if (district !== 'square') this.putGround(district);
      for (const id of IDS.filter((key) => key.startsWith(district + '-'))) {
        const at = this.save.returnAt[id];
        if (at !== undefined) this.g.fight.dens.restore(id, Math.max(0, at - this.g.save.seconds));
      }
    }
  }

  private putGround(district: Region): void {
    const { g } = this, { camps, elite } = GROUNDS[district], level = ORDER.indexOf(district) + 1;
    camps.forEach(({ name, guards, pin }, i) => {
      const id = `${district}-den-${i + 1}`, at = g.at(role(point(pin ?? id)));
      const den = placeWave(g, id, at, { name, guards, level, width: 5.6, depth: 5.5 });
      g.fight.dens.add({ ...den, passive: true, respawn: RETURN[i] });
      this.posts.push({ id, at, name, level, elite: false });
    });
    const id = `${district}-elite`, at = g.at(role(point(id))), { kind, name } = VARIANTS[elite];
    const den = placeWave(g, id, at, { name, level, guards: [kind], variant: elite, width: 4, depth: 4 });
    g.fight.dens.add({ ...den, passive: true, respawn: 90 });
    this.posts.push({ id, at, name, level, elite: true });
  }

  private visit(district: Region): void {
    const { g } = this, { dens } = g.fight, { id, variant } = GROUNDS[district].rare, prior = this.visits.get(district);
    const now = windowAt(district, g.save.seconds);
    if (prior && (!now.present || prior.round !== now.round)) {
      const fighting = dens.of(id).some((f) => f.alive && f.awake);
      if (!fighting && (dens.cleared(id) || distance(g.hero.pos, prior.at) > 13)) {
        dens.remove(id);
        this.visits.delete(district);
      }
    }
    if (now.present && this.save.defeated[id] !== now.round && !this.visits.has(district)) {
      const key = siteKey(district, now.site), at = g.at(role(point(key))), { name, kind } = VARIANTS[variant];
      const level = ORDER.indexOf(district) + 1, den = placeWave(g, id, at, { name, level, guards: [kind], variant, width: 4, depth: 4 });
      dens.add({ ...den, once: true, passive: true });
      this.visits.set(district, { round: now.round, site: now.site, at, bypass: district === 'vein' ? this.findBypass(at) : null });
    }
    const current = this.visits.get(district), foe = dens.of(id)[0];
    if (current && foe?.alive && distance(g.hero.pos, foe.pos) < 10 && Math.abs(g.hero.pos.y - foe.pos.y) < 3 &&
        g.nav.lineClear(g.hero.pos, foe.pos) && !g.log.flag(seen(id, current.site))) {
      g.log.raise(seen(id, current.site));
      g.say(`Sighted · ${foe.name} · Lv ${foe.level} Rare`, 4);
    }
  }

  private findBypass(at: Vec): Vec | null {
    for (const [dx, dz] of [[-3, 0], [0, -3], [3, 0], [0, 3]]) {
      const p = this.g.nav.nearest({ x: at.x + dx, y: at.y, z: at.z + dz }, 1);
      if (p && Math.abs(p.y - at.y) < 0.45 && this.g.nav.lineClear(at, p)) return p;
    }
    return null;
  }

  private fought(e: FightEvent): void {
    if (e.type !== 'kill' || !e.credited) return;
    for (const d of REGIONS) {
      const { id, variant } = GROUNDS[d].rare, v = this.visits.get(d);
      if (!v || e.foe.den !== id || e.foe.variant !== variant) continue;
      this.save.defeated[id] = v.round;
      this.g.log.raise(seen(id, v.site));
      this.g.prize(id);
      return;
    }
  }
}
