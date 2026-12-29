// What a mission's fights bring him: experience, coins and things, a level when the fight is over, and gear on his body. The page says which
// game he is in (`joins`) and gives a tick; whoever draws it listens (`on`) or reads the getters. It draws nothing and knows no mission by name.
//
// In a mission he fights at its own level or one over it, whatever he has reached: the bosses are measured there. What is shown is his real one.
import { expectedTier } from '../combat/balance';
import { Arc } from '../bow/arc';
import { harness } from '../bow/fittings';
import type { Fight } from '../combat/fight';
import { SKILLS, TECHNIQUES } from '../combat/skills';
import type { Vec } from '../core/hook';
import { Rng } from '../core/rng';
import type { Foe } from '../foes/foe';
import type { OwnKind } from '../foes/mind';
import { better, canDiscard, drop, type Gear, type Item, reward, salvage, type Slot, slotOf, stow, wear, wornOf } from '../game/items';
import { Habits } from './habits';
import { foePay, MAX_LEVEL, toNext } from './pay';
import beatPart from './parts/beat';
import bowPart, { type Harness } from './parts/bow';
import habitsPart from './parts/habits';
import type { Quest } from './quest';
import { his } from './street-camps';
import type { Visit } from './visit';

/** what lies on the floor until he comes by */
export interface Fallen { readonly id: number; readonly item: Item; /** where it lies */ readonly at: Vec; /** where it fell from */ readonly from: Vec; /** s since it fell */ t: number }
export type HaulEvent =
  | { type: 'paid'; xp: number; coins: number; foe: string; /** null: from nobody who stood somewhere */ at: Vec | null }
  /** the mission is over, and pays */
  | { type: 'end'; xp: number; coins: number }
  | { type: 'fell'; what: Fallen }
  /** `how`: put on at once, for that place was bare; into the bag; or the bag was full and it is parts now. `better`: than what he wears there */
  | { type: 'took'; item: Item; how: 'worn' | 'bag' | 'parts'; better: boolean }
  | { type: 'wore'; item: Item }
  | { type: 'bow'; text: string }
  /** something else about his things or his coins has changed: in a shop, in the menu */
  | { type: 'fits' }
  | { type: 'level'; level: number; /** what he can do from now on, as the skill list calls it */ learns: string[] }
  /** a mission that lent him levels is finished: this one is his now */
  | { type: 'keeps'; level: number };

const RULES = {
  /** he takes it as he walks by, this near (m) */ near: 1.5,
  /** and once nobody fights any more it comes to him after so long (s) */ comes: 4,
  /** and it lies this far from any edge (m) */ edge: 0.8,
  /** the first thing of all falls from the third man, so that nobody plays a mission without having seen one */ first: 3,
  /** a level waits until the fight has been over for so long (s) */ calm: 0.35,
} as const;
const BLADE_ONLY: readonly Slot[] = ['bow'];

/** Where what he leaves comes to lie: where he fell. Who only gave up stands there on his own feet, so it lies between the two of them */
const lands = (f: Foe, to: Vec): Vec => { const { x, y, z } = f.pos; if (!f.yielded) return { x, y, z }; const d = Math.hypot(to.x - x, to.z - z) || 1, k = Math.min(1, d / 2) / d; return { x: x + (to.x - x) * k, y, z: z + (to.z - z) * k }; };
export class Haul {
  readonly fallen: Fallen[] = [];
  private readonly ears: ((e: HaulEvent) => void)[] = []; private readonly known = new WeakSet<Fight>(); private readonly paid = new WeakSet<Foe>(); /** heads he has beaten before: they leave something as seldom as a plain man */ readonly again = new WeakSet<Foe>(); private readonly rng: Rng;
  private fight: Fight | null = null; private shown: number; private quiet = 0; private ids = 0; private beaten = 0;
  /** he has left this stay for good: from now on it hears nothing of the quests any more. (Not when the page is only being saved) */
  readonly ends: () => void;
  constructor(private readonly visit: Visit, private readonly quest: Quest, private readonly soon: () => void = () => {}) {
    const { person } = visit.earner, at = visit.file.mine.get(beatPart).at; // (a mission that was only counted, for he went straight to a later one, still has its beat in the save: src/one/run.ts)
    visit.earner.lends(quest.level, visit.quests.book.quests.filter((q) => q.kind === 'main' && visit.quests.done(q.id) && !(q.id in at)).length);
    this.shown = !this.lent && person.told === person.level - 1 ? person.told : person.level; if (!this.lent) person.told = this.shown; this.rng = new Rng(`${quest.id}/${person.played}/${visit.gear.next}`);
    this.had = visit.earner.total; this.purse = person.coins;
    this.ends = visit.quests.onEvent((e) => { if (e.type !== 'over' || e.how !== 'done' || e.quest.id !== quest.id) return; const xp = visit.earner.total - this.had, coins = person.coins - this.purse; this.counts(); if (xp > 0 || coins > 0) this.tell({ type: 'end', xp, coins }); const lent = visit.earner.keeps(); person.told = Math.min(this.shown, person.level); if (lent) this.tell({ type: 'keeps', level: person.told }); });
  }
  /** all he had earned when it was last looked at: what is more at the end of the mission, the end has paid */
  private had = 0; private purse = 0;
  private counts(): void { this.had = this.visit.earner.total; this.purse = this.visit.earner.person.coins; }
  on(f: (e: HaulEvent) => void): this { this.ears.push(f); return this; }
  private tell(e: HaulEvent): void { for (const f of this.ears) f(e); }

  /** He is out in the street, and in no mission: he fights at the level he has, and every foe pays what a foe of the street pays */
  free = false;
  // ---------------------------------------------------------------- what there is to show
  /** the level that has been celebrated: the real one may be one ahead until the fight is over */
  get level(): number { return this.shown; }
  /** this mission has lent him levels that he keeps only if he finishes it */
  get lent(): boolean { return (this.visit.earner.person.lent?.xp ?? 0) > 0; }
  /** 0 to 1, to the next one */
  get share(): number { return this.shown < this.visit.earner.person.level ? 1 : this.visit.earner.share; }
  get xp(): { now: number; next: number } { const { person } = this.visit.earner; return this.shown < person.level ? { now: toNext(this.shown), next: toNext(this.shown) } : { now: person.xp, next: person.level === MAX_LEVEL ? 0 : toNext(person.level) }; }
  get coins(): number { return this.visit.earner.person.coins; }
  /** what he fights at in this mission */
  get fights(): number { return this.free ? Math.max(this.quest.level, this.shown) : Math.max(this.quest.level, Math.min(this.quest.level + 1, this.shown)); }

  // ---------------------------------------------------------------- what he does with it
  /** out of the bag and on. False: it is not in there */
  wear(id: number): boolean { const { gear } = this.visit; if (!wear(gear, id)) return false; const item = Object.values(gear.worn).find((i) => i?.id === id)!; this.dress(); this.soon(); this.tell({ type: 'wore', item }); return true; }

  /** taken apart for scrap */
  salvage(id: number): boolean { const is = salvage(this.visit.gear, id); if (is) this.soon(); return !!is; }
  get gear(): Gear { return this.visit.gear; }
  get harness(): Harness | null { return harness(this.visit); }
  get ownsBow(): boolean { return this.harness?.owned.includes('arc') ?? false; }
  private get excluded(): readonly Slot[] { return this.ownsBow ? [] : BLADE_ONLY; }
  /** something was put on elsewhere: in the menu */
  refits(): void { this.dress(); this.soon(); this.tell({ type: 'fits' }); }

  /** what he does in it, counted (habits.ts) */ readonly habits = new WeakMap<Fight, Habits>();
  /** the game he is in now: asked for in every tick, and it does something only when it is another one */
  joins(fight: Fight): void {
    if (fight === this.fight) return;
    this.sweeps();
    this.fight?.fighter.arc?.cancel();
    this.fight = fight;
    const arc = fight.fighter.arc = new Arc(fight, this.visit.file.hero.get(bowPart), this.soon);
    arc.notice = text => this.tell({ type: 'bow', text });
    this.dress(); if (this.known.has(fight)) return; this.known.add(fight); this.habits.set(fight, new Habits(this.visit.file.hero.get(habitsPart), fight));
    fight.on((e) => { if (e.type === 'kill' && fight === this.fight && (this.free ? his(e) : e.credited || e.cause === 'fall')) this.pays(e.foe); if (e.type === 'boss_yield') this.pays(e.foe); });
  }
  /** what else changes him while it lasts: a meal. Whoever adds one calls refits() when it begins and when it is over */
  readonly adds: ((worn: ReturnType<typeof wornOf>) => ReturnType<typeof wornOf>)[] = [];
  private dress(): void {
    const { fight, fights } = this; if (!fight) return;
    const { fighter } = fight, fit = this.harness?.active;
    if (fighter.worn.fit !== fit) fighter.arc?.cancel();
    fighter.worn = this.adds.reduce((w, add) => add(w), wornOf(this.visit.gear, fights, fit));
    const worn = fighter.worn;
    fighter.learnt = this.shown;
    if (fighter.level !== fights || fighter.extra !== worn.health) fighter.grow(fights, expectedTier(fights), worn.health);
  }
  /** Each man pays once. One who is out for good without having died, on the end of his line, is beaten as well */
  private pays(f: Foe): void {
    if (this.paid.has(f) || !this.fight || f.unpaid || (f.kind.family as string) === 'zhen') return; this.paid.add(f); this.beaten++; const { earner, gear } = this.visit, at = lands(f, this.fight.hero.pos), purse = this.free ? earner.foe(f.rank, f.level) : earner.missionFoe(this.quest, f.rank), p = purse.xp ? purse : earner.take(this.little(f)); this.counts();
    if (p.xp || p.coins) this.tell({ type: 'paid', xp: p.xp, coins: p.coins, foe: f.kind.name, at });
    const got = drop(this.rng, gear, { level: Math.max(this.quest.level, f.level), rank: this.again.has(f) ? 'common' : f.rank }, this.shown, false, this.excluded, gear.next === 1 && this.beaten >= RULES.first); gear.parts += got.parts;
    // (a rare in the street leaves what he is known for, the first time; after that he leaves what the dice say)
    const leaves = f.variant?.replaceAll('_', '-') ?? (f.kind as Pick<OwnKind, 'leaves'>).leaves, named = this.free && f.rare && leaves ? reward(gear, leaves, this.excluded) : null, item = named ?? got.item; if (item) this.finds(item, at);
    this.soon();
  }
  /** a thing falls there for him to take: out of a man's hand, or out of a chest. Its `id` is new: `visit.gear.next++` */
  finds(item: Item, at: Vec): void { const what: Fallen = { id: ++this.ids, item, from: { x: at.x, y: at.y + 1, z: at.z }, at: this.lies(at), t: 0 }; this.fallen.push(what); this.tell({ type: 'fell', what }); }
  /** the named thing that a story pays (`pays` in its file): before his feet, once and never again. False: there is no such thing yet, or he has had it */
  reward(name: string): boolean { const { fight, visit: { gear } } = this, item = fight && reward(gear, name); if (!item) return false; this.finds(item, fight.hero.pos); this.soon(); return true; }
  /** a thing for good work, before his feet */
  prize(): void { const { visit: { gear }, fight, rng } = this; if (!fight) return; const { item, parts } = drop(rng, gear, { level: this.shown, rank: 'elite' }, this.shown, false, this.excluded, true); gear.parts += parts; if (item) this.finds(item, fight.hero.pos); }
  /** who wants to know of deeds that are no fights */ readonly deeds = new Set<(what: string) => void>();
  /** for something else than a foe: a contract */
  gives(p: { xp: number; coins: number }, from: string, /** what he has done, for a contract that waits for it */ deed?: string): void { if (deed) for (const f of [...this.deeds]) f(deed); this.counts(); this.tell({ type: 'paid', xp: p.xp, coins: p.coins, foe: from, at: null }); this.soon(); }
  /** the mission's purse is empty, for he had to begin a fight again: each still gives a little */
  private little(f: Foe): { xp: number; coins: number } { const p = foePay(f.rank, Math.max(this.quest.level, f.level), this.shown); return { xp: Math.ceil(p.xp / 4), coins: 1 }; }
  /** On the floor under the man, or as near to him as there is floor for `edge` metres round it: one never has to step to an edge for it. On a roof too
   *  narrow for that, where it is furthest from both */
  private lies(p: Vec): Vec {
    const { phys, heroGround: h } = this.fight!, high = (x: number, z: number, y: number): number | null => { const hit = phys.cast(x, y + 1, z, 0, -1, 0, 3.2); return hit && Math.abs(y + 1 - hit.t - h.y) < 2.2 ? y + 1 - hit.t : null; };
    const room = (at: Vec): number => { let free: number = RULES.edge; for (let i = 0; i < 8; i++) for (const r of [0.3, 0.55, RULES.edge]) { if (r > free) break; const a = i * Math.PI / 4, is = high(at.x + Math.sin(a) * r, at.z + Math.cos(a) * r, at.y); if (is === null || Math.abs(is - at.y) > 0.45) { free = Math.min(free, r - 0.3); break; } } return free; };
    const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz) || 1, steps = Math.min(24, Math.ceil(d / 0.4)); let best: Vec = { ...h }, most = -1;
    // (from where he fell to the hero, and then round the hero)
    const spots = [...Array.from({ length: steps + 1 }, (_, i) => ({ x: p.x - dx * i / steps, z: p.z - dz * i / steps, y: p.y + (h.y - p.y) * i / steps })), ...Array.from({ length: 16 }, (_, i) => { const a = Math.atan2(dx, dz) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 4, r = i < 8 ? 1.1 : 2; return { x: h.x + Math.sin(a) * r, z: h.z + Math.cos(a) * r, y: h.y }; })];
    for (const s of spots) { const y = high(s.x, s.z, s.y); if (y === null) continue; const at = { x: s.x, y, z: s.z }, free = room(at); if (free >= RULES.edge) return at; if (free > most) { most = free; best = at; } }
    return best;
  }

  /** after the fight's own tick. `still`: he looks on, at a film or a talk, and a new level would be lost on him. `parry`: s that button has been down */
  tick(dt: number, still = false, parry = 0): void {
    const { fight, visit: { earner: { person } } } = this; if (!fight) return; this.habits.get(fight)?.tick(parry);
    for (const f of fight.foes) if (f.yielded && f.alive && !this.paid.has(f)) this.pays(f);
    this.quiet = fight.fighting ? 0 : this.quiet + dt; const h = fight.hero.pos;
    for (const x of [...this.fallen]) { x.t += dt; if (x.t > 0.6 && (Math.hypot(x.at.x - h.x, x.at.y - h.y, x.at.z - h.z) < RULES.near || (this.quiet > RULES.comes && x.t > RULES.comes))) this.takes(x); }
    // (a level in the middle of a fight would close his wounds there, and nobody would see it)
    if (this.shown < person.level && this.quiet > RULES.calm && !still && fight.fighter.alive) this.rises();
  }
  /** he has played it to its end, or goes to another place: what is his by then is his now */
  settles(): void { this.sweeps(); }
  private rises(): void { this.shown++; if (!this.lent) this.visit.earner.person.told = this.shown; this.dress(); this.soon(); this.tell({ type: 'level', level: this.shown, learns: TECHNIQUES.filter((id) => SKILLS[id].level === this.shown).map((id) => SKILLS[id].name) }); }
  /** the page goes away: what still lies there is his */
  leaves(): void { this.sweeps(); }
  /** nothing is left behind */
  private sweeps(): void { for (const x of [...this.fallen]) this.takes(x); }
  private takes(x: Fallen): void {
    const i = this.fallen.indexOf(x); if (i < 0) return; this.fallen.splice(i, 1); const { gear } = this.visit, { item } = x, bare = !gear.worn[slotOf(item)], is = better(item, gear, this.shown) > 0, bag = stow(gear, item);
    const on = bag && bare && wear(gear, item.id); if (on) this.dress(); this.soon(); this.tell({ type: 'took', item, how: on ? 'worn' : bag || !canDiscard(item) ? 'bag' : 'parts', better: is });
  }
}
