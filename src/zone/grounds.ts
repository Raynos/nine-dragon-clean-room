// A mission's place once the mission is over: the street is his to walk, its camps fill again, a rare comes by, and there is always a contract.
// What stands where is the place's own (src/districts/<id>/zone.ts); this keeps it to the save and tells the screen. It draws nothing.
import { RULES } from '../combat/data';
import type { TalkerAt } from './open/talkers';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { PATIENCE, type Den, type DenFoe } from '../foes/dens';
import { KINDS } from '../foes/data';
import type { Foe } from '../foes/foe';
import { OWN } from '../foes/kinds';
import { GridNav, LateNav, type Box3 } from '../foes/nav';
import { variantKind } from '../foes/variants';
import type { Mark, Mmo, Task } from '../mmo/state';
import type { Round } from './clock';
import type { People } from './people';
import type { Finds } from './finds';
import type { Haul } from './haul';
import jobsPart, { type Jobs } from './parts/jobs';
import { camp, his, holdCamps } from './street-camps';
import type { ArenaAt } from './open/arena';
import type { TroubleAt } from './open/trouble';
import type { WayOut } from './open/ways';
import { CARDS } from './city/district';
import type { RaceAt } from '../life/race-posts';
import type { RoundAt } from '../life/rivets';
import type { BreathAt } from '../life/breaths';
import type { HoistAt } from '../life/hoist';
import type { KiteFightAt } from '../life/kite-fight';
import type { ChaseAt } from '../life/chase';
import type { LampsAt } from '../life/lamps';
import type { SortingAt } from '../life/sorting';
import type { SeatAt } from './open/seats';
import type { InsideAt } from './rooms/open/inside';
import type { Gambling } from '../life/table-look';
import type { Visit } from './visit';
import { AWAITED, ENOUGH, WARDENS, fits, levelOf, standsAt, towards, wardenJob, wardenOf, type Warden } from './wardens';
import { matched, metAt } from './reach';
import { stepsOf, type Doing, type Work } from './works';

export interface Camp extends Omit<Den, 'wounds' | 'once' | 'foes'> {
  /** On a roof, or anywhere the street's own ways don't reach: they walk about in this box and nowhere else */ roof?: Box3;
  /** its pin on the map */ mark: Vec; /** it is the hard one here: a level above whoever comes early */ hard?: boolean;
  /** in a place that keeps its levels: one man less for whoever comes so early that they are held down for him (reach.ts) */ fewer?: true;
  /** who stands there, another band each time it has been emptied: all of them as many (the save knows them by their places) */ bands: readonly (readonly DenFoe[])[];
}
export interface Job { /** once for all grounds */ id: string; name: string; text: string; of: number; counts(f: Foe): boolean; /** where to */ at: Vec;
  /** the place it is done in, if that is another one: he takes it here, and there it is that place's own job of the same `id`. `way`: how he gets there */ in?: string; way?: string;
  /** offered only while this is so, at his level: the place it is done in may not be open yet */ when?: (level: number) => boolean;
  /** it is no fight: it counts when this has ended well (Haul.gives) */ deed?: string;
  /** it is about the head of the district: once in a life, and the last that hangs there (wardens.ts) */ warden?: Warden; /** as much as so many contracts */ pays?: number;
  /** it is something else than beating somebody: how it is done (src/zone/works.ts) */ work?: Work;
  /** One link of a chain through several districts: each is done once in a life, and offered first. `after`: the link before it, without which nobody offers it. `next`: the
   *  one after it, and `says` where that one waits: it stands on the right until he has taken it. `reward`: the last one pays a thing with a name (src/game/items.ts). `through`:
   *  the districts it leads through: nobody begins it before all of them are open and he has been told of them. Several in `next`: they all want the same
   *  thing, and he decides who gets it: each names the others in `or`, and once one is done nobody offers those */ chain?: { after?: string; through?: readonly string[]; next?: string | readonly string[]; or?: readonly string[]; says?: string; reward?: string } }
/** a contract of another kind than fighting: `of`, `counts` and `at` follow from what is to be done */
export const workOf = (id: string, name: string, text: string, work: Work, chain?: Job['chain']): Job => ({ id, name, text, work, ...(chain ? { chain } : {}), of: stepsOf(work), counts: () => false, at: work.kind === 'bring' ? work.take.at : work.kind === 'find' ? work.at[0]! : work.kind === 'run' ? work.through[0]! : work.at });
/** A district's list of contracts, camps or rares, by their ids, each made by itself: one that fails is left out and named in the console, and its district
 *  stands without it. In a plain list it would take the whole district down. (tests/zone/every-state.test.ts and tools/open-saves.mjs fail on that word) */
export const each = <T>(district: string, what: string, all: Readonly<Record<string, (id: string) => T>>): T[] =>
  Object.entries(all).flatMap(([id, make]) => { try { return [make(id)]; } catch (e) { console.warn(`the city goes on without the ${what} ${id} of ${district}:`, e); return []; } });
export interface Ground {
  /** where the next mission begins, if it names no door of its own */ missions?: Vec;
  /** the places in it that missions and travel call by name: where he stands, and how he faces */ spots?: Readonly<Record<string, { at: Vec; facing: number }>>;
  /** counters where nobody of the place stands: the shops bring a keeper of their own to `<id>-keeper` (src/zone/shops/stand.ts) */ keepers?: readonly string[];
  /** its camps keep the levels that are written here, however weak he is who comes: for a place behind a gate that warns of them (while the story doesn't lead that high: reach.ts). A part does as its district says on the map (tests/zone/titles.test.ts) */ fixed?: true;
  /** A dungeon: each gang keeps to its own part and hears nothing of the next one's fight, and whoever is beaten stays away until he comes another time */ closed?: true;
  /** s until a contract of it hangs there again; AGAIN if it doesn't say */ again?: number; /** The contracts of the street beside it: the two never rest both. When the last of all is paid here, the one there that would come first is there at once */ beside?: readonly string[];
  id: string; name: string; levels: readonly [number, number]; camps: readonly Camp[]; /** none: a place of peace, and what he has taken on elsewhere waits for him there */ jobs: readonly Job[]; /** where work hangs out. Without a board, ask in person or read local offers in the quest log. */ board?: Vec;
  /** Middles of more quiet ground: within ten metres nobody waits for him, and nobody follows him in. Its stops and counters are quiet by themselves (`quietOf`) */ quiet?: readonly Vec[]; /** where its smith buys and sells */ smith?: Vec;
  rares: readonly Rare[]; /** room for somebody in trouble (src/zone/open/trouble.ts) */ trouble?: TroubleAt; /** its ways out to other places, on foot (src/zone/open/ways.ts) */ ways?: readonly WayOut[];
  /** what there is to be found here (src/zone/open/explore.ts) */ finds?: Finds;
  /** its open rooms, with what one does in them (src/zone/open/open-rooms.ts) */ inside?: readonly InsideAt[];
  /** its races over the roofs (src/zone/open/races.ts) */ races?: readonly RaceAt[]; /** its rounds: a row of rivets, the bad one found by ear (src/zone/open/rounds.ts) */ rounds?: readonly RoundAt[]; /** trays on a rope, pulled up to somebody's window (src/zone/open/hoists.ts) */ hoists?: readonly HoistAt[]; /** kites flown against each other, line over line (src/zone/open/kite-fights.ts) */ kiteFights?: readonly KiteFightAt[]; /** a bed whose machine has stopped: he breathes for whoever lies there, by hand and on the beat (src/zone/open/breaths.ts) */ breaths?: readonly BreathAt[]; /** lamps he lights against the clock, in any order (src/zone/open/lamps.ts) */ lamps?: readonly LampsAt[]; /** post that he sorts into nine boxes against the clock (src/zone/open/sorting.ts) */ sorting?: readonly SortingAt[]; /** races against a rival who goes beside him (src/zone/open/chases.ts) */ chases?: readonly ChaseAt[]; /** where they fight for money (src/zone/open/arena.ts) */ arena?: ArenaAt; /** where they play for coins (src/zone/open/tables.ts) */ tables?: readonly Gambling[]; /** where he may simply sit (src/zone/open/seats.ts) */ seats?: readonly SeatAt[];
  /** what he pulls and lets go again, by a hold (src/zone/open/levers.ts); `show`: the name its own look knows it by, `on` and `off` */ levers?: readonly { id: string; at: Vec; /** m */ reach?: number; /** s */ hold?: number; /** the word that pulls it */ on: string; /** the word that lets it go */ off: string; show: string }[];
  /** who says something when he asks, a line at a time (src/zone/open/talkers.ts) */ talkers?: readonly TalkerAt[];
  /** who lives there (src/zone/open/people.ts) */ people?: People;
}
export interface Rare extends Round { name: string; level: number; /** where the city's own ways don't reach, as for a camp */ roof?: Box3; foe: Omit<DenFoe, 'at'>; /** by the names in `at` */ spots: Readonly<Record<string, Vec>> }
export const eliteOf = (f: Pick<DenFoe, 'kind' | 'own' | 'variant'>): boolean => !!(f.own ? f.own.elite : f.variant ? variantKind(f.variant).elite : KINDS[f.kind].elite);
/** Nobody meets a kind before its level (foes.json, each kind's `levels`): until then a plain one of his own people stands in his place */
/** thieves and works men: who stands in for them wears no guard's helmet */ const THIEVES: ReadonlySet<string> = new Set(['gang', 'works', 'cutoff']);
const grown = (f: DenFoe, level: number): DenFoe => (!f.own || f.own.elite || f.own.levels[0] <= level ? f : { ...f, own: OWN[THIEVES.has(f.own.family) ? 'cleaver' : 'baton'] });
/** how far from where it stands a rare notices him (m) */
const NOTICES = 5;
/** with every camp empty the first that he doesn't see is back after so many seconds; from so far away (m) */
const HURRY = { left: 8, far: 12 } as const;
/** m: so near nobody appears beside him, and so near nobody before his eyes, when he walks into a district */
const SUDDEN = { beside: 9, seen: 25 } as const;
/** so many men of a camp lost without a blow, and it is known that it has no floor */
const LOST = 4;
/** m: nearer than this a gang that he looks at doesn't come back (dens.ts, SEEN, from each of its posts) */
const STAYS = 45;
/** s without a fight, and the next whole gang comes to a beginner who stays in their camp */
const IDLE = 45;
/** m: higher or lower than that is another floor */
const STOREY = 3;
/** Up to this level health begins to come back as soon as nobody fights him, so much of it a second, until his own rest does it (RULES.restAfter): ten to
 *  fifteen seconds from nothing to all, so that a meal is worth its coins. Below that share of it nobody gives him new work */
const REST = { level: 3, rate: 0.05, share: 0.7 } as const;
/** and up to that level the last man of a gang gives him breath: that share of his health, so much of it a second, also if the next gang is on him already */
const BREATH = { share: 0.45, rate: 0.2 } as const;
/** the share of his health that one blow of an ordinary man takes at the most. The hard ones, the rares and the bosses hit as hard as they do in a mission */
const PLAIN = 0.22;
/** s: a contract that has been paid hangs there again after this long. Whoever wants to go on fighting has the gangs, which pay each time */
const AGAIN = 600;
const clock = (s: number): string => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;

/** a contract whose enemies are more levels above him than this comes without its large sign, and says its level in red. The sign comes once he is near enough */
const ABOVE = 3;
/** every so many contracts he gets a thing as well */
const PRIZE = 3;
/** Measured with the ordinary test player: in a camp that isn't a hard one, no strong man comes for somebody below level 4, and at 4 he has one plain man with him */
const EASY = { none: 3, one: 4 } as const;

/** Whoever has just begun (below this level) meets no hard camp and no rare, a gang comes two and two, the second two so many seconds after the first, and
 *  there are so many between the blows of two different men. A second gang lets him be while the first stands, and no more are on him at once than `most`:
 *  before he has beaten a gang, and after it. And until then its men step up one by one, so many seconds apart if the first still stands: a fight he can read */
const NEW = { below: 2, pair: 2, next: 8, apart: 1.5, most: [2, 3], steps: 12 } as const;
/** Up to this level a plain gang is back after so many seconds: he has few places to go to, and walks between them otherwise */
const SOON = { level: 2, secs: 25 } as const;
/** m: how far quiet ground goes, and how much further in he has to be before they let him go; and camps nearer to each other than that take turns */
export const QUIET = 10; const EDGE = 1, TURNS = 7;
/** the counters a place can have (src/zone/shops, open/food.ts), and how far from a quiet place's edge a man of a gang still stands at least */
const COUNTERS = ['smith', 'trader', 'bench', 'cook', 'noodles', 'tea', 'tailor'] as const, CLEAR = 2.5;
/** Where nobody follows him: what the place says itself, and by itself every travel stop and every counter. That circle is smaller where a gang, a rare, or work that is a fight has its
 *  place near by, for on quiet ground none of them would come at him */
export function quietOf(g: Ground): { name: string; at: Vec; r: number }[] {
  const card = CARDS.find((c) => c.id === g.id), all = { ...card?.spots, ...g.spots }, t = g.trouble, way = t?.from ?? { x: 0, z: 0, yaw: 0 };
  const theirs = [...g.camps.flatMap((c) => c.bands.flat().flatMap(({ at }) => [at, ...(c.walks ? [0.25, 0.5, 0.75, 1].map((k) => ({ x: at.x + c.walks!.by.x * k, y: at.y + c.walks!.by.y * k, z: at.z + c.walks!.by.z * k })) : [])])), ...g.rares.flatMap((x) => Object.values(x.spots)),
    ...g.jobs.flatMap(({ work: w }) => (w?.kind === 'hold' ? [w.at, ...w.from] : [])), ...(t?.spots ?? []).map((z) => ({ x: way.x + z * Math.sin(way.yaw), y: t!.floor(z), z: way.z + z * Math.cos(way.yaw) }))];
  return [...(g.quiet ?? []).map((at) => ({ name: 'its own', at, r: QUIET - EDGE })), ...[...Object.keys(card?.stops ?? {}), ...COUNTERS.flatMap((n) => [n, `${n}-keeper`])].flatMap((name) => { const at = all[name]?.at; if (!at) return []; const r = Math.min(QUIET - EDGE, ...theirs.map((p) => far(p, at) - CLEAR)); return r > 1 ? [{ name, at, r }] : []; })];
}
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export class Grounds {
  private readonly dens: readonly Den[]; private readonly out = new Map<string, { den: string; at: Vec }>(); private readonly empty = new Map<string, boolean>(); private t = 0; private calm = 0; private told = false; private over = false; private readonly lets: () => void;
  private readonly deed = (what: string): void => { const { job } = this; if (!this.over && job?.deed === what && this.on(job)) this.counts(job, 1); };
  readonly ground: Ground;
  constructor(ground: Ground, private readonly fight: Fight, private readonly visit: Visit, private readonly haul: Haul, private readonly mmo: Pick<Mmo, 'zone' | 'area' | 'marks' | 'tasks' | 'note'>, private readonly soon: () => void = () => {}, /** he walks in over its border */ foot = false) {
    const head = wardenOf(ground.id); this.ground = ground = head ? { ...ground, jobs: [...ground.jobs, wardenJob(head, () => haul.level)] } : ground;
    if (foot) for (const c of ground.camps) if (this.sudden(c)) this.early.add(c.id);
    haul.free = true; haul.deeds.add(this.deed); this.dens = ground.camps.map((c) => { const level = this.stand(c), nav = c.roof ? new LateNav(fight.phys, c.roof) : null; return camp({ ...c, level, foes: this.band(c, level), unseen: true, /* (they come once the floor under them is felt) */ waits: () => nav?.ready === false || this.waits(c.id, c.mark, !!c.hard), ...(nav && { nav }) }); }); for (const c of ground.camps) this.empty.set(c.id, visit.city.campBack(c.id, c.respawn) > 0); for (const d of this.dens) fight.dens.add(d);
    this.lets = holdCamps(fight, visit, this.dens, soon); this.rounds(); const quiet = quietOf(ground); if (quiet.length) fight.dens.quiet = (p) => quiet.some((q) => far(p, q.at) < q.r); fight.director.apart = () => (this.fresh ? NEW.apart : 0);
    fight.dens.holds = (id) => (this.fresh || !!ground.closed) && fight.foes.some((f) => f.awake && f.alive && !f.yielded && f.den !== id); fight.dens.most = () => (this.fresh ? NEW.most[visit.won.camps.length ? 1 : 0] : Infinity); fight.most = PLAIN; fight.dens.steps = () => (this.fresh && !visit.won.camps.length ? NEW.steps : 0);
    this.deaf = fight.on((e) => { if (this.over) return; if (e.type === 'kill' && e.cause === 'lost') this.bares(e.foe); if (e.type === 'kill' && his(e)) { this.beats(e.foe); this.fell(e.foe); } if (e.type === 'hero_down') this.felled = e.tell?.foe.den ?? fight.foes.find((f) => f.awake && f.alive)?.den ?? null; });
  }
  /** he leaves it, and stays in the same game: its camps and rares go with it, and the save knows them */
  private readonly deaf: () => void;
  end(): void { if (this.over) return; this.over = true; this.deaf(); this.haul.deeds.delete(this.deed); this.lets(); this.fight.dens.quiet = this.fight.dens.holds = this.fight.dens.most = this.fight.dens.steps = null; this.fight.director.apart = null; this.fight.most = 1; for (const { den } of this.out.values()) this.fight.dens.remove(den); this.out.clear(); }
  /** Whoever comes here early finds them no stronger than he is, the hard ones a level above him: the place is open from the first evening on */
  private level(of: number, hard = false, elite = false): number { return this.ground.fixed ? metAt(of, this.haul.level) : matched(of, this.haul.level, hard, elite); }
  /** the level of the gang that stands there now, or next */
  private stand(c: Camp): number { return this.level(c.level, c.hard, this.band(c, 20).some(eliteOf)); }
  private get fresh(): boolean { return !this.ground.fixed && this.haul.level < NEW.below; }
  /** Two gangs on one ground take turns, and a rare takes his: who is there holds it. He doesn't see the next ones come */
  private readonly held = new Set<string>();
  /** he was that near when he walked in */ private readonly early = new Set<string>();
  /** he would see them come out of the air: they wait until he is farther off, or looks elsewhere */
  private sudden({ mark, bands }: Camp): boolean { const { fight } = this, h = fight.hero.pos; return [mark, ...bands.flat().map((f) => f.at)].some((p) => far(p, h) < SUDDEN.beside || (far(p, h) < SUDDEN.seen && fight.seesAt(p))); }
  private busy(id: string, mark: Vec): boolean { return this.holder(id, mark) !== null; }
  /** the name of whoever stands on that ground now */
  private holder(id: string, mark: Vec): string | null {
    const { out, ground: { camps, rares }, fight: { dens } } = this, there = (x: string, ...m: Vec[]): boolean => x !== id && m.some((p) => far(p, mark) < TURNS) && dens.of(x).some((f) => f.alive && !f.yielded);
    return camps.find(({ id: c, mark: m, walks: w }) => there(c, m, ...(w ? [{ x: m.x + w.by.x, y: m.y + w.by.y, z: m.z + w.by.z }] : [])))?.name ?? rares.find((r) => { const o = out.get(r.id); return !!o && there(o.den, o.at); })?.name ?? null;
  }
  private later(id: string, mark: Vec, hard: boolean): boolean { return !this.fight.dens.of(id).length && ((hard && this.fresh) || this.busy(id, mark)); }
  /** Camps with no floor under their men: all of them were lost before anybody had struck one. They stay away until he comes to this district again, or they would be made anew without end */
  private readonly bare = new Map<string, number>();
  private bares(f: Foe): void {
    const { den } = f, c = this.ground.camps.find((x) => x.id === den); if (!c || f.hurtAt > -Infinity) return; const n = (this.bare.get(c.id) ?? 0) + 1; this.bare.set(c.id, n);
    if (n === LOST) console.warn(`the gang ${c.id} stays away: there is no floor under its men (a camp beyond the city's own ways needs a \`roof\`)`);
  }
  /** beaten since he came down here (`closed`) */ private readonly gone = new Set<string>();
  private waits(id: string, mark: Vec, hard: boolean): boolean {
    if (this.gone.has(id)) return true; const { held, fight } = this; if ((this.bare.get(id) ?? 0) >= LOST) { held.add(id); return true; } if (this.later(id, mark, hard)) { held.add(id); this.kept.delete(id); return true; }
    const c = this.ground.camps.find((x) => x.id === id); if (c && this.late(c)) { held.delete(id); this.early.delete(id); return false; }
    if (c && this.early.has(id)) { if (this.sudden(c) && !this.outwaits(id)) return true; this.early.delete(id); }
    if (held.has(id) && (far(fight.hero.pos, mark) < HURRY.far || fight.seesAt(mark)) && !this.outwaits(id)) return true; held.delete(id); this.kept.delete(id); return false;
  }
  /** Since when only his eyes keep them away. After a while they come all the same, on their feet: whoever looks where he walks would never meet anybody (dens.ts, `PATIENCE`) */
  private readonly kept = new Map<string, number>();
  private outwaits(id: string): boolean { const { time } = this.fight, from = this.kept.get(id) ?? time; this.kept.set(id, from); if (time - from < PATIENCE) return false; this.kept.delete(id); const d = this.dens.find((x) => x.id === id); if (d) d.enters = true; return true; }
  /** as a beginner meets a gang: two of them, and then the others */
  private halves({ bands }: Camp, n: number): [DenFoe[], DenFoe[]] { const plain = bands.filter((b) => !b.some(eliteOf)), b = plain[Math.floor(n / 2) % plain.length] ?? bands[0]; return [b.slice(0, NEW.pair), b.slice(NEW.pair)]; }
  /** which of the two comes next, one man smaller if they have felled him, and how many are still to come after them */
  private half(c: Camp): { men: DenFoe[]; after: number } { const n = this.save.bands[c.id] ?? 0, [two, rest] = this.halves(c, n), late = n % 2 > 0 && rest.length > 0, all = late ? rest : two; return { men: all.slice(0, Math.max(1, all.length - (this.save.less[c.id] ?? 0))), after: late ? 0 : rest.length }; }
  /** the second half of a beginner's gang is due: it comes to him where he stands, and doesn't wait until he moves on */
  private late(c: Camp): boolean { return this.called(c) || (this.fresh && !c.hard && (this.save.bands[c.id] ?? 0) % 2 > 0 && this.half(c).after === 0 && this.halves(c, this.save.bands[c.id] ?? 0)[1].length > 0); }
  /** His contract still needs men of this gang: the next ones come to him too, or he would stand there with three of four. One he has not begun yet brings them only to
   *  whoever stands in their camp, and to a beginner only after a rest */
  private called(c: Camp): boolean { const job = this.ground.jobs.find((j) => this.on(j)), { min, max } = c.box, { x, y, z } = this.fight.hero.pos, within = x > min.x && x < max.x && y > min.y && y < max.y && z > min.z && z < max.z; return !!job && (this.on(job)!.have > 0 || (within && (!this.fresh || this.calm > IDLE))) && !job.work && !job.in && !job.deed && !(c.hard && this.fresh) && c.bands.some((b) => b.some((f) => job.counts({ den: c.id, rank: eliteOf(f) ? 'elite' : 'common' } as unknown as Foe))); }
  /** he has begun on them and still needs some: these don't let him wait in an empty place. (Whoever became level 2 between a beginner's first two men and the third stood there for 25 s) */
  private partly(c: Camp): boolean { const job = this.ground.jobs.find((j) => this.on(j)); return !!job && this.on(job)!.have > 0 && this.called(c); }
  /** his contract is on this gang's leader and nobody else: then he comes with the very next of them, at every level: from level 4 on one had to beat two gangs without him first. To a beginner he comes with one plain man. (Every district is open from the first minute: whoever took this one at level 1 waited for him in vain) */
  private led(c: Camp): boolean { const job = this.ground.jobs.find((j) => this.on(j)), counts = (rank: string): boolean => !!job!.counts({ den: c.id, rank } as unknown as Foe); return !!job && !job.work && !job.in && !job.deed && counts('elite') && !counts('common'); }
  private band(c: Camp, level: number): DenFoe[] {
    const { bands, hard } = c, n = this.save.bands[c.id] ?? 0, led = !hard && this.led(c); if (this.fresh && !hard && !led) return this.half(c).men.map((f) => grown(f, level));
    const hero = this.haul.level, ease = !hard && !this.ground.fixed, turn = bands.map((_, i) => bands[(n + i) % bands.length]), hers = (led || (ease && hero <= EASY.none) ? turn.find((b) => b.some(eliteOf) === led) : null) ?? turn[0], strong = hers.find(eliteOf);
    const early = !!c.fewer && level < c.level, plain = early ? hers.map(eliteOf).lastIndexOf(false) : -1;
    return (ease && strong && hero <= EASY.one ? [strong, ...hers.filter((f) => f !== strong).slice(0, 1)] : hers.filter((_, i) => i !== plain)).map((f) => grown(f, level));
  }
  private breath = 0;
  private beats(f: Foe): void { const { less } = this.save; if (less[f.den] && !this.fight.foes.some((x) => x !== f && x.den === f.den && x.alive && !x.yielded)) delete less[f.den]; if (this.haul.level <= REST.level && f.den && !this.fight.foes.some((x) => x !== f && x.den === f.den && x.alive && !x.yielded)) { this.breath = BREATH.share; if (this.ground.smith && !this.save.sells && this.visit.gear.bag.length) this.sells = true; } }
  /** where a chain goes on, for as long as he hasn't taken the next link */
  private get leads(): Task[] { const { paid, on } = this.save; return this.ground.jobs.flatMap(({ id, name, chain }): Task[] => (chain?.next && chain.says && id in paid && ![chain.next].flat().some((n) => n in paid || Object.values(on).some((x) => x.id === n)) ? [{ id: `${id}.lead`, kind: 'side', name, lines: [{ text: chain.says }] }] : [])); }
  /** after his first gang one line about the smith, once, until he has been there */
  private sells = false;
  private get trade(): Task[] { const { smith } = this.ground; if (!this.sells || !smith) return []; if (far(this.fight.hero.pos, smith) < 3 || !this.visit.gear.bag.length) { this.sells = false; this.save.sells = true; this.soon(); return []; } return [{ id: 'sell', kind: 'side', name: 'Sell what you found', lines: [{ text: 'The smith buys it' }], at: smith }]; }
  private breathes(dt: number): void { const { fighter: f } = this.fight; if (!f.alive || f.down) { this.breath = 0; return; } const n = Math.min(this.breath, BREATH.rate * dt); this.breath -= n; f.hp = Math.min(f.maxHp, f.hp + f.maxHp * n); }
  /** Whoever felled him has had what he wanted and goes. Others come in his place, later, and no contract sends him there meanwhile */
  private felled: string | null = null;
  private after(): void {
    const { felled: id, fight, visit, save: { on }, ground, job } = this, { fighter } = fight, c = ground.camps.find((x) => x.id === id); if (!c || !fighter.alive || fighter.down) return; this.felled = null;
    /* (in a dungeon they are the way on: whoever loses to them finds them there again, all of them, and keeps his contract. They went for half an hour, and he walked past) */ if (ground.closed) { fight.dens.leaves(c.id, 0); this.t = 0; return; }
    if (job && on[this.key()] && this.camp(job)?.c.id === id) {
      delete on[this.key()];
      if (this.save.mine === job.id) this.save.mine = null;
      this.mmo.note({ type: 'task', name: job.name, what: 'failed' });
    }
    if (this.fresh && !c.hard) { const { bands, less } = this.save; less[c.id] = 1; /* (the same ones again, not those after them) */ if (!this.empty.get(c.id)) bands[c.id] = (bands[c.id] ?? 0) - 1; } visit.city.beat(c.id); if (this.fresh && !c.hard) visit.city.hurry(c.id, NEW.next, c.respawn); fight.dens.leaves(c.id, c.respawn ?? 0); this.t = 0; this.soon();
  }
  private get save() { return this.visit.file.hero.get(jobsPart); }
  /** how far he is with it, if he has it. One for another place is kept there */
  private key(j?: Job): string { return j?.in ?? this.ground.id; }
  /** how he does the one he has, if it is no fight. `Open`'s part for the camps keeps it (src/zone/open/camps.ts) */
  doing: Doing | null = null;
  get begun(): { job: Job; work: Work; have: number; turn: number; left?: number } | null {
    const { job } = this, on = job?.work && this.on(job);
    if (!job?.work || !on) return null;
    const work = job.work;
    let left: number | undefined;
    if (work.kind === 'bring' && work.secs && on.have === 1) {
      const now = this.visit.city.clock.now;
      // An old save can have the parcel but no deadline. Start its clock once.
      if (on.until === undefined || on.until > now + work.secs) { on.until = now + work.secs; this.soon(); }
      left = Math.max(0, on.until - now);
    }
    // A saved find accepted before the shop added its tool already has
    // the article. Only a fresh acceptance can send someone to the tool.
    const prepared = work.kind === 'find' && work.prepare && !on.needsPrep;
    const have = prepared ? Math.max(1, on.have) : on.have;
    return { job, work, have, turn: this.save.done, ...(left === undefined ? {} : { left }) };
  }
  /** so many steps of it are behind him now */
  steps(job: Job, have: number): void {
    const on = this.on(job); if (!on) return;
    if (job.work?.kind === 'find' && job.work.prepare && have > 0) delete on.needsPrep;
    if (job.work?.kind === 'bring' && job.work.secs) {
      if (have === 1 && !on.have) on.until = this.visit.city.clock.now + job.work.secs;
      if (!have) delete on.until;
    }
    if (have > on.have) this.counts(job, have - on.have); else { on.have = have; this.soon(); }
  }
  private on(j: Job): Jobs['on'][string] | null { const is = this.save.on[this.key(j)]; return is?.id === j.id ? is : null; }
  /** Only accepted work. Reading a board, walking in or finishing the last job never signs him up. */
  get job(): Job | null { return this.ground.jobs.find((j) => this.on(j)) ?? null; }
  /** s until they are there again; Infinity: they wait for their turn, or until he is no beginner any more */
  private back(c: Camp): number { return this.visit.city.campBack(c.id, c.respawn) || (this.held.has(c.id) || this.early.has(c.id) || this.fight.dens.rests.has(c.id) || this.later(c.id, c.mark, !!c.hard) || this.stays(c) ? Infinity : 0); }
  /** their time is up, but he stands there, or looks at the place from near by, and nobody comes out of the air: they are not there yet, and nothing says that they are */
  private stays(c: Camp): boolean { const { fight } = this; return (this.save.bands[c.id] ?? 0) > 0 && !this.late(c) && !fight.dens.of(c.id).length && far(c.mark, fight.hero.pos) < STAYS; }
  /** does this contract count men of that gang? */
  private wants(j: Job, c: Camp): boolean { return this.band(c, 20).some((f) => j.counts({ den: c.id, rank: eliteOf(f) ? 'elite' : 'common' } as unknown as Foe)); }
  /** where a job sends him: the nearest camp of its people that is there, else the one that is back first. Null: it is not about a camp */
  private camp(j: Job): { c: Camp; back: number } | null {
    const { ground, fight: { hero: { pos: h } } } = this;
    return ground.camps.filter((c) => this.wants(j, c)).map((c) => ({ c, back: this.back(c) })).sort((a, b) => a.back - b.back || far(a.c.mark, h) - far(b.c.mark, h))[0] ?? null;
  }
  /** s until this contract hangs there again (one that would take longer than any can is from another city's clock) */
  /** a link of a chain that is behind him, or that nobody offers yet */
  private shut({ id, chain, warden }: Job): boolean { const { paid } = this.save; if (warden) return id in paid || this.visit.won.heads.includes(warden.id) || !this.due(warden); return !!chain && (id in paid || !!chain.or?.some((x) => x in paid) || !!chain.through?.some((d) => !CARDS.find((c) => c.id === d)?.open) || (!!chain.after && !(chain.after in paid))); }
  /** The last contract hangs there for whoever has done two others here or is strong enough. Without a board he must be both. */
  private due(w: Warden): boolean { const { ground: { jobs, board }, save: { paid }, haul: { level } } = this, some = jobs.filter((j) => !j.warden && j.id in paid).length >= ENOUGH; return board ? some || fits(w, level) : some && fits(w, level); }
  /** in a dungeon: all the gangs of this contract lie. (One that only waits until he comes nearer doesn't: it counted as beaten too, and he got the contract for the gang behind it) */
  private lies(j: Job): boolean { const to = this.camp(j); return !!to && to.back > 0 && this.ground.camps.filter((c) => this.wants(j, c)).every((c) => this.gone.has(c.id) || this.visit.city.campBack(c.id, c.respawn) > 0); }
  private rests(j: Job): number { if (this.shut(j) || (this.ground.closed && !this.on(j) && this.lies(j))) return Infinity; const left = (this.save.paid[j.id] ?? 0) - this.visit.city.clock.now; return left > 0 && left <= AGAIN ? left : 0; }
  /** what is said where nothing is left to take. Null: there is work */
  get none(): string | null {
    const { jobs } = this.ground;
    if (!jobs.length || this.job || this.askers.length || this.choices().length) return null;
    if (this.hurt) return 'You are hurt. Rest or eat first.';
    const next = Math.min(...jobs.map((j) => this.rests(j)).filter((s) => s > 0 && s < Infinity));
    if (next < Infinity) return `New work in ${Math.ceil(next / 60)} min`;
    if (jobs.some((j) => this.save.on[this.key(j)])) return 'Finish the contract there first.';
    if (jobs.some((j) => j.when && !j.when(this.haul.level))) return 'The route or your level is not ready.';
    return 'No work just now';
  }
  private get hurt(): boolean { const { hp, maxHp } = this.fight.fighter; return hp < maxHp * REST.share; }
  /** none on, and the next one is his to choose at the board */
  get idle(): boolean { return !!this.ground.board && !!this.ground.jobs.length && !this.job; }
  /** A street without a gang and without a board: whoever has something to do there asks him himself, each at his own place, and the tracker is quiet until he has said yes */
  private get asked(): boolean { const { jobs, board, camps } = this.ground; return !board && !camps.length && !!jobs.length && !jobs.some((j) => this.on(j)); }
  /** those who ask him now */
  get askers(): readonly Job[] { return this.asked ? this.ground.jobs.filter((j) => !!j.work && !this.save.on[this.key(j)] && !this.rests(j) && (j.when?.(this.haul.level) ?? true) && (j.work.kind !== 'bring' || (j.work.take.lets?.() ?? true))) : []; }
  /** what hangs there now: three at most, those first whose people are there. Up to a roof nobody is sent who has just begun */
  choices(): { job: Job; says: string }[] {
    if (this.hurt || this.job) return [];
    const { ground: { jobs, closed }, save: { on, done } } = this, from = closed ? 0 : done;
    const all = jobs.map((_, i) => jobs[(from + i) % jobs.length])
      .filter((j) => !(this.asked && j.work) && !on[this.key(j)] && !this.rests(j) && (j.when?.(this.haul.level) ?? true))
      .map((job) => ({ job, to: this.camp(job) }))
      .filter(({ to }) => !(this.fresh && (to?.c.roof || to?.c.hard)));
    const last = all.filter((x) => x.job.warden), ordinary = all.filter((x) => !x.job.warden);
    if (!closed) ordinary.sort((a, b) => Number(!!b.job.chain) - Number(!!a.job.chain) || (a.to?.back ?? 0) - (b.to?.back ?? 0));
    return [...ordinary.slice(0, 3 - last.length), ...last].map(({ job, to }) => ({ job, says: to ? this.about(to) : job.way ?? '' }));
  }
  /** the level of a contract that is still too much for him, or 0. (Without a camp it is as hard as the way there: a place that keeps its levels has them all round) */
  private above(j: Job): number { if (j.warden) return fits(j.warden, this.haul.level) ? 0 : levelOf(j.warden, this.haul.level); const to = this.camp(j), { ground, haul } = this, level = to ? this.stand(to.c) : ground.fixed ? metAt(ground.levels[0], haul.level) : 0; return level > haul.level + ABOVE ? level : 0; }
  /** the large sign over a new one, or none yet */
  /** m: so near a head of a district who stands there nothing large comes of any other work */
  private meets(j: Job): boolean { return !j.warden && WARDENS.some((w) => far(standsAt(w), this.fight.hero.pos) < AWAITED && this.visit.headBack(w.id) <= 0); }
  private signs(j: Job): void { if (this.above(j) || this.meets(j)) this.unsaid = j.id; else { this.unsaid = null; this.mmo.note({ type: 'task', name: j.name, what: 'new' }); } }
  private unsaid: string | null = null;
  take(id: string): boolean {
    if (this.over || this.job) return false;
    const asker = this.askers.find((j) => j.id === id), job = asker ?? this.choices().find((c) => c.job.id === id)?.job;
    if (!job) return false;
    const { on, bands } = this.save, key = `${job.id}.ahead`, parcel = asker?.work?.kind === 'bring' ? asker.work : null;
    // A direct handoff has already put the parcel in his hands. In a
    // dungeon credit the gang members he beat before taking this job.
    on[this.key(job)] = { id, have: parcel ? 1 : bands[key] ?? 0, ...(parcel?.secs ? { until: this.visit.city.clock.now + parcel.secs } : {}) };
    if (job.work?.kind === 'find' && job.work.prepare) on[this.key(job)]!.needsPrep = true;
    delete bands[key];
    this.t = 0; this.signs(job); this.soon();
    return true;
  }
  /** where a camp is now: a patrol is where it walks */
  private where(c: Camp): Vec { const one = c.walks && this.fight.dens.of(c.id).find((f) => f.alive); return one ? { ...one.pos } : c.mark; }
  private about({ c, back }: { c: Camp; back: number }): string { if (this.ground.closed && back > 0 && (back < Infinity || this.gone.has(c.id))) return 'Beaten until you come another time'; if (back === Infinity) { const who = this.holder(c.id, c.mark); return who ? `First beat: ${who}` : 'They wait until you move on'; } const n = this.save.bands[c.id] ?? 0, half = this.fresh && !c.hard ? this.half(c) : null, now = half?.men.length ?? 0;
    if (back > 0) return half && !half.after && n % 2 ? `${now} more ${now > 1 ? 'come' : 'comes'} in ${clock(back)}` : `They come back in ${clock(back)}`; if (half?.after) return this.says(now + half.after, c); const men = this.dens.find((d) => d.id === c.id)!.foes; return this.says(men.length, c, men.some(eliteOf)); }
  /** how many wait there, and of what level: "3 men, level 1" (that a beginner meets them in two halves he sees by himself) */
  private says(n: number, c: Camp, hard = false): string { return `${n} ${n === 1 ? 'man' : 'men'}, level ${this.stand(c)}${!hard ? '' : n === 1 ? ', a hard one' : ', one of them hard'}`; }
  private deferred(): void {
    const { job } = this;
    if (job && this.above(job)) this.unsaid = job.id;
    else if (job && this.unsaid === job.id) this.signs(job);
  }
  private fell(f: Foe): void {
    const { visit, job } = this;
    for (const [id, { den }] of this.out) if (f.den === den) { visit.city.takeRare(id); if (!visit.won.rares.includes(id)) visit.won.rares.push(id); this.out.delete(id); this.soon(); }
    const n = f.rank === 'common' ? 1 : 3; if (job && !job.in && !job.deed && job.counts(f)) this.counts(job, n); else if (this.ground.closed) this.ahead(f, n);
    // (the first time that he beats the strong one of a gang something falls for certain; after that it is as the dice say)
    const { bands } = this.save; if (f.rank === 'elite' && f.den && !bands[`${f.den}.strong`]) { bands[`${f.den}.strong`] = 1; this.haul.prize(); this.soon(); }
  }
  /** In a dungeon he may take the gangs in any order, and none comes back: whoever he beats for a contract that is not his yet counts for it all the same. (The deck of the Golden Carp before the
   *  lodging under it: four men for nothing, and its contract was never to be had again) */
  private ahead(f: Foe, n: number): void {
    const { save: { bands, paid }, visit } = this, job = this.ground.jobs.find((j) => !j.work && !j.in && !j.deed && !this.on(j) && !this.shut(j) && !((paid[j.id] ?? 0) > visit.city.clock.now) && j.counts(f)); if (!job) return;
    const k = `${job.id}.ahead`, have = (bands[k] ?? 0) + n; if (have < job.of) bands[k] = have; else { delete bands[k]; this.pays(job); } this.soon();
  }
  private counts(job: Job, n: number): void {
    const { save: s } = this, on = this.on(job); if (!on) return; on.have = Math.min(job.of, on.have + n);
    if (on.have >= job.of) { delete s.on[this.key(job)]; if (s.mine === job.id) s.mine = null; this.pays(job); }
    this.soon();
  }
  private pays(job: Job): void {
    const { visit, save: s } = this; s.done++; const { now } = visit.city.clock, { jobs, again = AGAIN, beside } = this.ground, due = (id: string): number => (s.paid[id] ?? 0) - now; s.paid[job.id] = now + again;
    /* (two contracts there and three here, and after five minutes both streets by the square had nothing for ten) */ if (beside && [...jobs.map((j) => j.id), ...beside].every((id) => due(id) > 0)) s.paid[[...beside].sort((a, b) => due(a) - due(b))[0]!] = now;
    this.mmo.note({ type: 'task', name: job.name, what: 'done' }); this.haul.gives(visit.earner.errand('contract', job.pays), `Contract: ${job.name}`); if (s.done % PRIZE === 0) this.haul.prize(); if (job.chain?.reward) this.haul.reward(job.chain.reward);
  }
  /** a rare is there while the city says so. Whoever is fighting it goes on fighting it */
  private rounds(): void { for (const r of this.ground.rares) this.round(r); }
  private round(rare: Rare): void {
    if (this.fresh) return;
    const { ground: { id }, fight, visit, out } = this, spot = visit.city.rare(rare), at = spot === null ? null : rare.spots[spot], den = `${id}.${rare.id}.${spot}`, was = out.get(rare.id);
    if (was && was.den !== den && !fight.dens.of(was.den).some((f) => f.awake)) { fight.dens.remove(was.den); out.delete(rare.id); }
    // (one he has beaten leaves its empty den behind: the next one needs the name)
    if (!at || out.has(rare.id)) return; fight.dens.remove(den); out.set(rare.id, { den, at });
    const box = { min: { x: at.x - NOTICES, y: at.y - 1.5, z: at.z - NOTICES }, max: { x: at.x + NOTICES, y: at.y + 2.5, z: at.z + NOTICES } };
    fight.dens.add({ id: den, name: rare.name, level: this.level(rare.level, true), box, foes: [{ ...rare.foe, at, ...(rare.foe.own ? { rare: true } : {}) }], once: true, street: true, waits: () => this.waits(den, at, false), ...(rare.roof ? { nav: new GridNav(fight.phys, rare.roof) } : {}) });
  }
  /** once he has emptied it, the next band makes ready; and while nobody stands there it grows with him */
  private camps(d: Den, c: Camp): void {
    const { visit, fight, save, empty } = this, is = visit.city.campBack(c.id, c.respawn) > 0; if (is && !empty.get(c.id)) { const n = save.bands[c.id] = (save.bands[c.id] ?? 0) + 1; if (this.ground.closed) this.gone.add(c.id); if (!c.hard && !this.ground.fixed && this.haul.level <= SOON.level) visit.city.hurry(c.id, (this.fresh && n % 2) || this.partly(c) ? NEW.next : SOON.secs, c.respawn); this.soon(); } empty.set(c.id, is);
    fight.dens.sweeps(c.id, this.late(c)); if (fight.dens.of(c.id).length || visit.city.thinned(c.id).down.length) return; const level = this.stand(c); Object.assign(d, { level, foes: this.band(c, level), late: this.late(c) });
  }
  /** somebody is always there or on his way. (A crew over his head is not: whoever stays below walks from one empty place to the next) */
  private hurries(): void {
    if (this.ground.closed) return;
    const { ground: { camps }, visit: { city }, fight } = this, back = (c: Camp): number => this.back(c), h = fight.hero.pos;
    if (camps.length && !fight.fighting && camps.every((c) => back(c) > 0 || (!!c.roof && Math.abs(c.mark.y - h.y) > STOREY))) { const next = camps.filter((c) => back(c) < Infinity).filter(({ mark: m }) => Math.hypot(m.x - h.x, m.y - h.y, m.z - h.z) > HURRY.far && !fight.seesAt(m)).sort((a, b) => back(a) - back(b))[0]; if (next) city.hurry(next.id, HURRY.left, next.respawn); }
    // (the fight has a clock of its own for them)
    for (const c of camps) if (back(c) === 0 && !fight.dens.of(c.id).length) fight.dens.prepare(c.id);
  }
  private work(): Task[] {
    const { job, none } = this; if (!job && !this.ground.board && !this.ground.camps.length) return []; if (none) return [{ id: 'board', kind: 'contract', name: 'Contracts', lines: [{ text: none }] }];
    if (this.idle) return [{ id: 'board', kind: 'contract', name: 'Look for work', lines: [{ text: this.hurt ? 'You are hurt. Rest or eat first.' : 'Contracts hang at the board' }], at: this.ground.board }];
    if (!job) return []; const on = this.on(job), base = { id: job.id, kind: 'contract' as const, name: job.name };
    if (!on) return [];
    const above = this.above(job); if (job.work) return this.doing?.id === job.id ? [{ ...base, lines: [...this.doing.lines, ...(above ? [{ text: `Level ${above}`, above: true }] : [])], ...(this.doing.at ? { at: this.doing.at } : {}) }] : [];
    if (job.warden) return [{ ...base, lines: [{ text: job.text }, ...(above ? [{ text: `Level ${above}`, above: true }] : [])], at: towards(job.warden, this.fight.hero.pos) }];
    const to = this.camp(job), line = { text: job.text, have: on.have, of: job.of }; if (!to) return [{ ...base, lines: [line, ...(job.way ? [{ text: job.way }] : [])], at: job.at }];
    return [{ ...base, lines: [line, { text: this.about(to), ...(above ? { above: true } : {}) }], ...(to.back > 0 ? {} : { at: this.where(to.c) }) }];
  }
  tick(dt: number): void {
    const { ground, fight, visit, mmo } = this, { fighter } = fight; this.calm = fight.fighting ? 0 : this.calm + dt; if (this.haul.level <= REST.level && fighter.alive && this.calm > 0 && this.calm < RULES.restAfter) fighter.hp = Math.min(fighter.maxHp, fighter.hp + fighter.maxHp * REST.rate * dt); if (!this.told) { this.told = true; mmo.zone = ground.name; /* (the place may have been named already, by whoever keeps the map: in the city that is the district he stands in, and the city's own name would come over it) */ if (!mmo.area) mmo.note({ type: 'zone', name: ground.name, ...(ground.camps.length ? { levels: [this.level(Math.min(...ground.camps.map((c) => c.level))), this.level(ground.levels[1], true)] as const } : {}) }); }
    if (this.breath > 0) this.breathes(dt); if (this.felled) this.after(); if (!fight.fighting) this.deferred(); if ((this.t -= dt) > 0) return; this.t = 0.25; this.rounds(); this.hurries(); for (const [i, c] of ground.camps.entries()) this.camps(this.dens[i], c);
    const marks: Mark[] = ground.camps.filter((c) => this.back(c) < Infinity).map((c) => { const back = this.back(c); return { id: c.id, kind: this.band(c, 20).some(eliteOf) ? 'elite' : 'camp', at: this.where(c), name: c.name, level: this.stand(c), ...(back > 0 ? { back } : {}) }; });
    for (const r of ground.rares) { const is = this.out.get(r.id); if (is && !this.held.has(is.den)) marks.push({ id: is.den, kind: 'rare', at: is.at, name: r.name, level: this.level(r.level, true), rim: true }); }
    if (this.doing) marks.push(...this.doing.marks);
    if (ground.board && this.idle && !this.none) marks.push({ id: `${ground.id}.board`, kind: 'board', at: ground.board, name: 'Work' });
    for (const j of this.askers) marks.push({ id: `${j.id}.asks`, kind: 'board', at: j.at, name: j.name });
    mmo.marks = [...marks, ...mmo.marks.filter((m) => m.kind === 'loot')];
    mmo.tasks = [...this.work(), ...this.trade, ...this.leads];
  }
}
