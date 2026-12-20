import type { FightEvent } from '../combat/events';
import type { Vec } from '../core/hook';
import type { KindId } from '../foes/data';
import type { Den, DenFoe } from '../foes/dens';
import { VARIANTS, type VariantId } from '../foes/variants';
import type { Game } from '../game/game';
import type { RewardId } from '../game/items';
import { GATES, ORDER, floorNear, point, role, type District } from '../ground/atlas';
import { vec } from '../ground/city';
import type { PersonId } from '../quests/people';
import type { Offer } from './chapter';
import { districtAt, districtOpen } from './connections';
import { placeWave, THREAD } from './encounters';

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
const GROUNDS: Record<District, Ground> = {
  square: {
    camps: [
      { name: 'Below the shrine', guards: ['cleaver_boy', 'cleaver_boy', 'toll_shooter'] },
      { name: 'Impounded Goods Yard', guards: ['rope_dart', 'cleaver_boy', 'toll_shooter'] },
      { name: 'Pigeon Roofs', guards: ['cleaver_boy', 'rope_dart', 'toll_shooter'] },
    ],
    elite: 'toll_collector', rare: { id: THREAD, variant: 'red_thread', sites: 3 }, resident: 'mei',
  },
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
    elite: 'brass_butcher', rare: { id: 'glass-eel', variant: 'glass_eel', sites: 3 }, resident: 'ho',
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
const ROSTERS = new Map(ORDER.flatMap((district) => [
  ...GROUNDS[district].camps.map(({ guards }, i) => [`${district}-den-${i + 1}`, guards.length] as const),
  [`${district}-elite`, 1] as const,
]));
const RETURN = [65, 75, 85];
const ROUND = 120, VISIT = 65;
const range = (sites: number) => Array.from({ length: sites }, (_, i) => i);
const seen = (id: string, i: number) => `${id}-seen-${i + 1}`;
const siteKey = (district: District, i: number) => `${district}-rare-${i + 1}`;
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const rareLevel = (district: District) => Math.max(2, ORDER.indexOf(district) + 1);
export const HUNT_FLAGS: readonly string[] = ORDER.flatMap((d) => range(GROUNDS[d].rare.sites).map((i) => seen(GROUNDS[d].rare.id, i)));

export interface HuntSave {
  /** Earliest game time at which a cleared camp can return. */
  returnAt: Record<string, number>;
  /** Empty posts in unfinished camps, until their replacements can arrive. */
  partial: Record<string, { missing: number[]; replaceAt: number }>;
  /** Visitors that fell stay away for the rest of their round. */
  defeated: Record<string, number>;
  /** A broken mirror stays down for Pale Sister’s visit. */
  mirrorBroken?: number;
}
export function readHunts(value: unknown, seconds: number): HuntSave {
  const returnAt: Record<string, number> = {};
  const raw = value && typeof value === 'object' && 'returnAt' in value ? value.returnAt : null;
  if (raw && typeof raw === 'object') for (const id of ROSTERS.keys()) {
    const when = (raw as Record<string, unknown>)[id];
    if (typeof when === 'number' && Number.isFinite(when) && when >= 0) returnAt[id] = Math.min(when, seconds + 90);
  }
  const partial: HuntSave['partial'] = {};
  const leftovers = value && typeof value === 'object' && 'partial' in value ? value.partial : null;
  if (leftovers && typeof leftovers === 'object') for (const [id, size] of ROSTERS) {
    if (returnAt[id] !== undefined) continue;
    const camp = (leftovers as Record<string, unknown>)[id];
    if (!camp || typeof camp !== 'object' || !('missing' in camp) || !('replaceAt' in camp)) continue;
    const { missing, replaceAt } = camp;
    if (!Array.isArray(missing) || typeof replaceAt !== 'number' || !Number.isFinite(replaceAt) || replaceAt <= seconds) continue;
    const posts = [...new Set(missing.filter((i): i is number => typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < size))];
    if (posts.length && posts.length < size) partial[id] = { missing: posts, replaceAt: Math.min(replaceAt, seconds + 90) };
  }
  const defeated: Record<string, number> = {};
  const visitors = value && typeof value === 'object' && 'defeated' in value ? value.defeated : null;
  if (visitors && typeof visitors === 'object') for (const district of ORDER) {
    const id = GROUNDS[district].rare.id, round = (visitors as Record<string, unknown>)[id];
    if (typeof round === 'number' && Number.isInteger(round) && round >= 0 && round <= windowAt(district, seconds).round) defeated[id] = round;
  }
  const save: HuntSave = { returnAt, partial, defeated };
  const mirror = value && typeof value === 'object' && 'mirrorBroken' in value ? value.mirrorBroken : null;
  if (typeof mirror === 'number' && Number.isInteger(mirror) && mirror >= 0 && mirror <= windowAt('ward', seconds).round) save.mirrorBroken = mirror;
  return save;
}

interface Visit { den: Den; round: number; site: number; at: Vec; bypass: Vec | null }
interface Post { id: string; name: string; level: number; at: Vec; entrance: Vec; elite: boolean }
interface Report { id: RewardId; name: string; counter: string; district: District; sightings: string[]; rewarded: boolean }

const clock = (d: District, seconds: number) => seconds + ORDER.indexOf(d) * 13;
const windowAt = (d: District, seconds: number) => {
  const time = clock(d, seconds), round = Math.floor(time / ROUND);
  return { round, site: round % GROUNDS[d].rare.sites, present: time % ROUND < VISIT };
};

export class Hunts {
  private readonly save: HuntSave;
  private readonly districts = new Set<District>();
  private readonly visits = new Map<District, Visit>();
  private readonly posts: Post[] = [];

  constructor(private readonly g: Game) {
    this.save = readHunts(g.save.hunts, g.save.seconds);
    g.save.hunts = this.save;
    this.tick();
    g.fight.on((e) => this.fought(e));
  }

  get reports(): Report[] {
    const { log } = this.g, reports: Report[] = [];
    for (const district of ORDER) {
      const { id, variant, sites } = GROUNDS[district].rare;
      const sightings = range(sites).filter((i) => log.flag(seen(id, i))).map((i) => point(siteKey(district, i)).name);
      if (!sightings.length && id === THREAD && log.flag('thread-seen')) sightings.push(point('square-rare-1').name);
      if (!sightings.length) continue;
      reports.push({ id, name: VARIANTS[variant].name, counter: VARIANTS[variant].asks, district, sightings, rewarded: this.g.save.gear.rewards.includes(id) });
    }
    return reports;
  }
  get bypass(): Vec | null { return this.visits.get('vein')?.bypass ?? null; }
  campAt(id: string): Vec | null { return this.posts.find((p) => p.id === id)?.at ?? null; }
  entrance(id: string): Vec | null { return this.posts.find((p) => p.id === id)?.entrance ?? null; }

  tick(): void {
    this.openGrounds();
    for (const { id } of this.posts) this.keepCamp(id);
    for (const d of ORDER) if (this.districts.has(d)) this.visit(d);
  }

  private keepCamp(id: string): void {
    const { save, g } = this, state = g.fight.dens.reinforcementState(id);
    if (state && !state.missing) save.returnAt[id] = g.save.seconds + state.remaining;
    else delete save.returnAt[id];
    if (state?.missing) save.partial[id] = { missing: state.missing, replaceAt: g.save.seconds + state.remaining };
    else delete save.partial[id];
  }

  /** Current information for the resident, with the last visit recorded separately in the log. */
  report(d: District): string {
    const { id, variant } = GROUNDS[d].rare, { name } = VARIANTS[variant], v = this.visits.get(d);
    if (v && this.save.defeated[id] !== v.round && !this.g.fight.dens.cleared(id)) {
      return `${name} · Lv ${rareLevel(d)} Rare · ${point(siteKey(d, v.site)).name}`;
    }
    const untilReturn = Math.ceil(ROUND - clock(d, this.g.save.seconds) % ROUND);
    return `${name} · Away · Next visit in ${untilReturn} s`;
  }

  offer(add: Offer): void {
    const { g } = this, { fight } = g, { dens, fighter } = fight, bypass = this.bypass, h = g.hero.pos;
    if (fighter.down) return;
    const walkUp = (p: Vec, reach: number) => Math.hypot(p.x - h.x, p.z - h.z) <= reach &&
      Math.abs(p.y - h.y) < 1.8 && g.nav.lineClear(h, p);
    const rupture = dens.of('blue-rupture')[0];
    if (bypass && rupture?.canVent && walkUp(bypass, 1.9)) {
      add(bypass, 1.9, 'Open the pressure bypass', () => { rupture.vent(); });
    }
    if (fight.fighting || g.riding) return;
    for (const post of this.posts) {
      if (dens.cleared(post.id) || !dens.of(post.id).some((f) => f.alive && !f.awake)) continue;
      const label = `Challenge ${post.name} · Lv ${post.level}${post.elite ? ' Elite' : ''}`;
      const challenge = () => dens.engage(post.id);
      if (walkUp(post.at, 3.1)) add(post.at, 3.1, label, challenge, { small: true });
      if (walkUp(post.entrance, 2)) add(post.entrance, 2, label, challenge, { small: true });
    }
    for (const d of ORDER) {
      if (!this.districts.has(d)) continue;
      const { rare, resident } = GROUNDS[d], { name, asks } = VARIANTS[rare.variant], foe = dens.of(rare.id)[0], v = this.visits.get(d);
      if (v && foe?.open && !foe.awake && walkUp(foe.pos, 4) && fight.clear(fighter.eye, foe.chest)) add(foe.pos, 4, `Challenge ${name} · Lv ${foe.level} Rare`, () => {
        this.record(rare.id, v.site);
        g.say(asks, 5);
        dens.engage(rare.id);
      });
      const afterMa = d === 'vein' && g.log.flag('charge-fired');
      const who = afterMa ? 'chow' : resident, { pos } = g.folk.of(who);
      if (Math.hypot(pos.x - h.x, pos.z - h.z) > 4.1 || Math.abs(pos.y - h.y) > 1.8 || districtAt(pos) !== d) continue;
      // Pang can hear a request from farther away than he can inspect a
      // ticket. Do not turn a quest approach into an unrelated interview.
      // Unstarted side stories still leave a way to ask across the counter.
      if (who === 'pang' && g.chapter?.carriage.boarding?.onMark) continue;
      if (g.log.live().some(({quest, step, begun}) => (quest.main || begun) &&
          (step.goal.do === 'talk' || step.goal.do === 'shop') && step.goal.to === who)) continue;
      add(pos, 4.1, afterMa ? `Ask Chow about ${name}` : `Ask about ${name}`,
        () => g.say(this.report(d), 5), { small: true });
    }
  }

  private openGrounds(): void {
    for (const district of ORDER) {
      if (this.districts.has(district) || !districtOpen(district, this.g.log.save.flags)) continue;
      this.districts.add(district);
      this.putGround(district);
      for (const id of ROSTERS.keys()) {
        if (!id.startsWith(district + '-')) continue;
        const at = this.save.returnAt[id];
        const partial = this.save.partial[id];
        if (at !== undefined) this.g.fight.dens.restore(id, Math.max(0, at - this.g.save.seconds));
        else if (partial && partial.replaceAt > this.g.save.seconds) {
          this.g.fight.dens.restore(id, partial.replaceAt - this.g.save.seconds, partial.missing);
        }
      }
    }
  }

  private putGround(district: District): void {
    const { g } = this, { camps, elite } = GROUNDS[district], level = ORDER.indexOf(district) + 1;
    camps.forEach(({ name, guards, pin }, i) => {
      const id = `${district}-den-${i + 1}`, post = g.at(role(point(pin ?? id)));
      const at = id === 'square-den-2' ? { ...post, x: post.x + 2.8 } : post;
      const width = id === 'square-den-2' ? 3.1 : id === 'square-den-3' ? 3.35 : 5.6;
      const depth = id === 'square-den-3' ? 3.25 : 5.5, radius = id === 'square-den-2' ? 2.7 : undefined;
      const rank = district === 'square' && i === 2 ? 2 : level;
      const den = placeWave(g, id, at, { name, guards, level: rank, width, depth, radius });
      const entrance = this.entry(at, den.foes.map((f) => f.at), den.callAt!);
      g.fight.dens.add({ ...den, callAt: entrance, reinforce: true, passive: true, respawn: RETURN[i] });
      this.posts.push({ id, at, entrance, name, level: rank, elite: false });
    });
    const id = `${district}-elite`, at = g.at(role(point(id))), { kind, name } = VARIANTS[elite];
    const rank = Math.max(2, level);
    const den = placeWave(g, id, at, { name, level: rank, guards: [kind], variant: elite, width: 4, depth: 4 });
    const entrance = this.entry(at, den.foes.map((f) => f.at), den.callAt!);
    g.fight.dens.add({ ...den, callAt: entrance, reinforce: true, passive: true, respawn: 90 });
    this.posts.push({ id, at, entrance, name, level: rank, elite: true });
  }

  private entry(at: Vec, posts: readonly Vec[], fallback: Vec): Vec {
    const room = floorNear(at)?.id, { nav } = this.g;
    const doors = GATES.filter((g) => g.from === room || g.to === room).map((g) => nav.nearest(vec(g.at), 1.6))
      .filter((p): p is Vec => !!p && Math.abs(p.y - at.y) < 3.5 && distance(p, at) > 3.5);
    doors.sort((a, b) => distance(b, at) - distance(a, at));
    return doors.find((p) => posts.every((q) => nav.lineClear(p, q) || nav.path(p, q, 2300))) ?? fallback;
  }

  private visit(district: District): void {
    const { g } = this, { dens } = g.fight, { id, variant } = GROUNDS[district].rare, prior = this.visits.get(district);
    const now = windowAt(district, g.save.seconds);
    if (prior && (!now.present || prior.round !== now.round)) {
      const fighting = dens.of(id).some((f) => f.alive && f.awake);
      if (!fighting && (this.save.defeated[id] === prior.round || dens.cleared(id) || distance(g.hero.pos, prior.at) > 13)) {
        dens.remove(id);
        this.visits.delete(district);
      }
    }
    if (now.present && this.save.defeated[id] !== now.round && !this.visits.has(district)) {
      const key = siteKey(district, now.site), at = g.at(role(point(key))), { name, kind } = VARIANTS[variant];
      const wave = placeWave(g, id, at, { name, level: rareLevel(district), guards: [kind], variant, width: 4, depth: 4 });
      const den: Den = { ...wave, once: true, passive: true, mirrorBroken: district === 'ward' && this.save.mirrorBroken === now.round };
      dens.add(den);
      this.visits.set(district, { den, round: now.round, site: now.site, at, bypass: district === 'vein' ? this.findBypass(at) : null });
    }
    const current = this.visits.get(district), foe = dens.of(id)[0];
    if (current && foe?.open && !g.framed && !g.fight.fighter.down && !g.log.flag(seen(id, current.site)) &&
        distance(g.hero.pos, foe.pos) < 10 && g.fight.inView(foe) && !g.fight.hidden(foe) && g.fight.clear(g.fight.fighter.eye, foe.chest)) {
      this.record(id, current.site);
      g.say(`Sighted · ${foe.name} · Lv ${foe.level} Rare`, 4);
    }
  }

  private record(id: RewardId, site: number): void {
    this.g.log.raise(seen(id, site));
    if (id === THREAD) this.g.log.raise('thread-seen');
  }

  private findBypass(at: Vec): Vec | null {
    for (const [dx, dz] of [[-3, 0], [0, -3], [3, 0], [0, 3]]) {
      const p = this.g.nav.nearest({ x: at.x + dx, y: at.y, z: at.z + dz }, 1);
      if (p && Math.abs(p.y - at.y) < 0.45 && this.g.nav.lineClear(at, p)) return p;
    }
    return null;
  }

  private fought(e: FightEvent): void {
    if (e.type !== 'kill') return;
    if (this.g.fight.dens.noteReinforcementDefeat(e.foe)) {
      this.keepCamp(e.foe.den);
      return;
    }
    const sister = this.visits.get('ward');
    if (sister && e.foe.den === sister.den.id && e.foe.variant === 'drone') {
      sister.den.mirrorBroken = true;
      this.save.mirrorBroken = sister.round;
      return;
    }
    for (const d of ORDER) {
      const { id, variant } = GROUNDS[d].rare, v = this.visits.get(d);
      if (!v || e.foe.den !== id || e.foe.variant !== variant) continue;
      this.save.defeated[id] = v.round;
      if (!e.credited) return;
      this.record(id, v.site);
      if (id === THREAD && !this.g.log.flag('thread-grip')) {
        this.g.log.raise('thread-grip');
        this.g.earn(35);
        this.g.bark('guard.red-done');
      }
      this.g.prize(id);
      return;
    }
  }
}
