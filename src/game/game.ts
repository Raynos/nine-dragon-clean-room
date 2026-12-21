// The game round the fight: the first slice from a fresh start to its last scene. No renderer and no page: the
// tests and the bot play exactly this. The page (play.ts) feeds it the buttons, draws what it says, and saves it.
import { queueCall } from '../chapter/calls';
import { CALL_LINES } from '../chapter/script';
import { Directions } from '../chapter/directions';
import { Connections } from '../chapter/connections';
import { Chapter } from '../chapter/chapter';
import { CAST } from '../chapter/campaign';
import type { Look, Mover } from '../actors/mover';
import { oldPlan } from '../city/held';
import type { Station } from '../city/types';
import { CityQuery } from '../city/query';
import type { FightEvent } from '../combat/events';
import { expectedTier } from '../combat/balance';
import { Fight } from '../combat/fight';
import type { FightControls } from '../combat/fighter';
import type { Vec } from '../core/hook';
import type { Place } from '../core/place';
import { Rescue } from '../core/rescue';
import { fromCar, type Ride, type Rides } from '../core/rides';
import { G_WORLD } from '../core/physics';
import { isOpenGround } from '../core/safe-ground';
import { cellOf } from '../core/space';
import { CityNav } from '../foes/city-nav';
import { angDiff, Rng } from '../core/rng';
import type { Nav } from '../foes/nav';
import { DISTRICTS, STACK_FALL_Y } from '../ground/atlas';
import { M } from '../metrics';
import { QuestLog, type Facts, type QuestEvent } from '../quests/log';
import { PEOPLE, type PersonId } from '../quests/people';
import type { Beat, Choice, LineRef, Quest, SceneId, Step } from '../quests/types';
import { words, type Words } from '../quests/words';
import type { Columns } from '../world/columns';
import { LINE_ID } from '../world/open-rides';
import { CityDens } from './dens';
import { Folk } from './folk';
import { Passing } from './passing';
import { Moments } from './moments';
import { EDGE, Progress, type Grown } from './progress';
import { built, freshSave, type GameSave } from './state';
import { Ways } from './way';
import type { Foe } from '../foes/foe';
import { buyChapterItem, chapterCompletionXp, chapterStock, grantReward, type ChapterSeller } from '../chapter/economy';
import { districtShop, VENDORS } from '../chapter/vendors';
import { Bestiary } from '../chapter/bestiary';
import { asks, canDiscard, claim, salvage, type RewardId, drop, PART, price, rework, roll, ROOM, SLOTS, stow, titleOf, wear, wornOf, type Item, type Rank, type Slot } from './items';
import { buy, LINING, SELLERS, WARES, type WareId } from './shop';
import { groundOf, handCity, known, nameOf, pointOf } from './where';

/** A sale is reversible at the same open counter. The item keeps its
 * original identity, grade and price. Receipts never enter the save. */
export type Sale = { item: Item | null; parts: number; coins: number; name: string };

export type GameEvent =
  | { type: 'bell'; at: Vec }
  | QuestEvent
  | { type: 'line'; words: Words; aloud: boolean }
  | { type: 'bought'; ware: WareId | null; name: string }
  /** a foe left something there. `full`: no room in the bag, so the thing went for parts */
  | { type: 'loot'; at: Vec; coins: number; parts: number; item: Item | null; full: boolean }
  | { type: 'worn'; item: Item }
  | { type: 'recycled' | 'claimed'; item: Item }
  | { type: 'sold'; name: string }
  /** lines that may be next */
  | { type: 'soon'; lines: LineRef[] }
  | { type: 'level'; grown: Grown }
  | { type: 'coins'; n: number }
  | { type: 'startle'; at: Vec; /** something to look at, not to be afraid of: so long (s) */ secs?: number }
  /** a train goes by near the hero, whose nearest car is there */
  | { type: 'train'; at: Vec }
  | { type: 'xp'; n: number }
  | { type: 'note'; text: string }
  | { type: 'down' } | { type: 'up' }
  | { type: 'out'; from: Vec; to: Vec; street: string };

/** a talk on the screen */
export interface Box { who: PersonId | null; now: Words | null; choices: readonly Choice[] | null; pick: number; age: number; left: Beat[]; done: () => void; scene: SceneId | null }
export interface Prompt { text: string; hold: number; /** 0 to 1 */ held: number; act: () => void }
interface Offered { at: Vec; far: number; text: string; hold?: number; act: () => void }
/** `at`: the thing itself. `go`: where to run now, a little ahead on the way there. `left`: metres of way. `up`: over or under the hero */
/** `up`: how much higher it is, and 0 while the streets only slope there */
export interface Target { at: Vec; go: Vec; left: number; dist: number; up: number }

/** press within reach: of a person, of a thing */
const TALK = 2.9, USE = 2.6;
/** after a talk or a counter this long (s) nothing is offered */
const REST = 0.6;
/** the train waits so long at their stop for whoever is still in it (s) */
const WAITS = 60;
const STREET = 0.5;
/** down this long (s), then up again where it was last safe */
const DOWN = 2.4;
/** an honest place to get up: this far from any den (m), and no further than this from where they fell */
const CALM = 8, WAKE = 60;
/** Allow a save by the rooftop radio while the optional challengers sleep.
 * Keep clear of their ring. Defeat still checks the full 8 m on every camp. */
const WALK_PAST = 3;
const QUIET: FightControls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
/** where the blade is honed */
export const STALL = 'west-market:smith';

/** this near the edge of a glide the marker stops meaning the edge and means where it goes (m) */
const BRINK = 3;
/** who rises to a place is over its rail at this height (m) */
const CLEARS = 5;
/** so far under the rail a hero who was on the train's roof has fallen off it (m) */
const FELL = 8;
/** Maximum downward probe for a street reachable from the rail above Dragon Gate. */
const RAIL_DROP = 50;

export interface GameSetup { place: Place; hero: Mover; rides: Rides; /** the old plan's floor map, or the way-finder of the hand-built city */ cols: Columns | Nav; save?: GameSave; seed?: number | string }

export class Game {
  readonly chapter: Chapter | null;
  readonly bestiary: Bestiary | null;
  readonly connections: Connections | null;
  readonly fight: Fight;
  readonly dens: CityDens;
  readonly nav: Nav;
  readonly moments: Moments;
  readonly passing: Passing;
  readonly log: QuestLog;
  readonly progress: Progress;
  readonly rescue: Rescue;
  readonly folk: Folk;
  /** (of the old city only) */
  readonly where = handCity() ? null : new CityQuery(oldPlan().PLAN);
  box: Box | null = null;
  prompt: Prompt | null = null;
  /** what is being said by the way, and what comes after it */
  saying: Words | null = null;
  /** a short word for the player that nobody says */
  note: string | null = null;
  /** how far the rides turned the hero this tick */
  turned = 0;
  time = 0;
  downs = 0;
  /** set by whoever can play cutscenes: true when it has begun one, and then it calls sceneOver */
  playScene: ((id: SceneId) => boolean) | null = null;
  /** a cutscene has the hero */
  framed = false;
  /** whose counter is open */
  shop: { who: PersonId | null; name: string; wares: readonly WareId[]; stock: Item[] | null; work: readonly Slot[]; sales: Sale[] } | null = null;
  /** says a line and gives its length (s); without one, a reader's pace */
  voice: ((w: Words) => number) | null = null;
  hush: (() => void) | null = null;
  /** what is said by the way waits */
  held = false;
  private sayT = 0;
  private noteT = 0;
  private holding: { at: Vec; text: string; start: number; seen: number; done: boolean } | null = null;
  private queue: LineRef[] = [];
  private downFor = 0;
  private closedAt = -Infinity;
  private streetT = 0;
  readonly rides: Rides;
  private readonly place: Place;
  readonly hero: Mover;
  private readonly ground = new Map<string, Vec>();
  /** places to get up at, the latest last */
  private camps: { at: Vec; on: string }[] = [];
  /** the last named street under the hero's feet */
  street: string;
  private told = new Set<string>();
  private ears: ((e: GameEvent) => void)[] = [];
  readonly save: GameSave;
  private foughtAt = -Infinity;
  private hookedAt = -Infinity;
  readonly directions = new Directions(this);
  private readonly ways = new Ways();
  private shown: { key: string; t: number; to: Target | null } | null = null;

  constructor(s: GameSetup) {
    this.rides = s.rides; this.hero = s.hero; this.place = s.place;
    this.save = s.save ?? freshSave();
    const cols = 'plan' in s.cols ? s.cols : null;
    this.nav = cols ? CityNav.all(cols) : (s.cols as Nav);
    const stack = !!handCity()?.stack;
    this.progress = new Progress(this.save.progress, stack);
    this.log = new QuestLog(built(), this.save.quests, stack ? CAST : PEOPLE);
    this.camps = [{ ...this.save.spot, at: { ...this.save.spot.at } }];
    this.street = this.save.spot.on;
    this.rescue = new Rescue(s.hero, () => this.camps[this.camps.length - 1].at, stack ? STACK_FALL_Y : undefined);
    const { phys } = s.place, ready = (p: Vec): boolean => phys.hasCell(cellOf(p.x, p.y, p.z)) && phys.hasCell(cellOf(p.x, Math.max(0, p.y - 2), p.z));
    this.fight = new Fight({ place: s.place, hero: s.hero, nav: this.nav, level: this.progress.save.level, tier: this.tier(), stackKit: stack, seed: s.seed ?? 'city', ready, moved: () => this.moved() });
    if (stack) this.fight.fighter.restoreWeapons(this.save.weapons);
    this.loot = new Rng(`loot ${s.seed ?? ''} ${Math.round(this.save.seconds)} ${this.save.gear.next}`);
    this.strengthen();
    this.dens = new CityDens(this.fight, cols, this.nav, (q) => this.log.isDone(q));
    this.folk = new Folk(this.log, this.nav);
    this.connections = stack ? new Connections(phys, this.rides, this.log.save.flags) : null;
    this.chapter = this.connections ? new Chapter(this) : null;
    this.bestiary = this.chapter ? new Bestiary(this) : null;
    this.moments = new Moments(this, this.rides); this.passing = new Passing(this, this.rides);
    this.fight.on((e) => this.fought(e));
    this.log.on((e) => this.quested(e));
    for (const { step } of this.log.live()) this.prepare(step);
    // the lifts they had opened (a station that is gone is nobody's loss)
    for (const r of s.rides.rides) for (const st of r.spec.stops) if (this.save.lifts.includes(st.id)) r.reached.add(st.id);
  }
  /** as it is to be kept */
  kept(): GameSave {
    this.save.lifts = this.rides.rides.flatMap((r) => r.spec.stops.filter((st) => st.street && r.reached.has(st.id)).map((st) => st.id));
    if (this.fight.fighter.stackKit) this.save.weapons = this.fight.fighter.keepWeapons();
    this.chapter?.switchPuzzle.keepSpot();
    const spot = this.chapter?.escape.checkpoint ?? this.chapter?.defense.checkpoint ?? this.chapter?.hawk.checkpoint;
    return spot ? { ...this.save, spot: { on: spot.on, at: { ...spot.at } } } : this.save;
  }
  on(f: (e: GameEvent) => void): void { this.ears.push(f); }
  private emit(e: GameEvent): void { for (const f of this.ears) f(e); }
  /** the hero as strong as the level, the edge and what they wear make them */
  private strengthen(): void {
    const p = this.progress.save, f = this.fight.fighter;
    f.worn = wornOf(this.save.gear, p.level);
    f.grow(p.level, this.tier(), p.lining * LINING + f.worn.health);
  }
  private readonly loot: Rng;
  /** out of the bag and on */
  wear(id: number): boolean {
    const { gear } = this.save, i = gear.bag.find((x) => x.id === id);
    if (!i || !wear(gear, id)) return false;
    this.strengthen();
    this.emit({ type: 'worn', item: i });
    return true;
  }
  claim(id: number): boolean {
    const { gear } = this.save, item = gear.claimBox.find((x) => x.id === id);
    if (!item || !claim(gear, id)) return false;
    this.emit({ type: 'claimed', item });
    return true;
  }
  recycle(id: number): boolean {
    const item = salvage(this.save.gear, id);
    if (!item) return false;
    this.emit({ type: 'recycled', item });
    return true;
  }
  /** Sell a piece of loose equipment or the requested number of parts. */
  sell(what: number | 'parts', count = this.save.gear.parts): boolean {
    const { gear } = this.save;
    if (!this.shop) return false;
    let sale: Sale;
    if (what === 'parts') {
      if (!Number.isSafeInteger(count) || count < 1 || count > gear.parts) return false;
      gear.parts -= count;
      sale = {item:null, parts:count, coins:count*PART, name:count===1?'1 part':`${count} parts`};
    } else {
      const n = gear.bag.findIndex(x => x.id === what);
      if (n < 0 || !canDiscard(gear.bag[n])) return false;
      const [item] = gear.bag.splice(n,1);
      sale = {item, parts:0, coins:price(item), name:titleOf(item)};
    }
    this.shop.sales.unshift(sale);
    this.win(sale.coins);
    this.emit({type:'sold', name:sale.name});
    return true;
  }

  buyBack(sale: Sale): boolean {
    const {shop} = this, {gear}=this.save, p=this.progress.save;
    if (!shop || p.coins<sale.coins || (sale.item && gear.bag.length>=ROOM)) return false;
    const index=shop.sales.indexOf(sale);
    if (index<0) return false;
    shop.sales.splice(index,1);
    p.coins-=sale.coins;
    if (sale.item) gear.bag.unshift(sale.item);
    else gear.parts+=sale.parts;
    this.emit({type:'bought',ware:null,name:sale.name});
    return true;
  }
  /** something off the counter, into the bag */
  take(id: number): boolean {
    const stock = this.shop?.stock, i = stock?.find((x) => x.id === id), { gear } = this.save, p = this.progress.save;
    if (!stock || !i || p.coins < asks(i) || gear.bag.length >= ROOM) return false;
    if (this.chapter && i.id < 0) {
      if (!buyChapterItem(gear, p, i, this.save.seconds)) return false;
    } else { p.coins -= asks(i); stow(gear, i); }
    stock.splice(stock.indexOf(i), 1);
    this.emit({ type: 'bought', ware: null, name: titleOf(i) });
    return true;
  }
  prize(id: RewardId): void {
    const gift = grantReward(this.save.gear, id);
    if (!gift) return;
    this.say(titleOf(gift.item) + (gift.queued ? ' · Waiting in your claim box' : ' · In your bag'), 4);
    if (!gift.queued) this.emit({ type: 'loot', at: { ...this.hero.pos }, coins: 0, parts: 0, item: gift.item, full: false });
  }
  /** the smith brings what is worn there up to the hero's level */
  rework(s: Slot): boolean {
    const { gear } = this.save, p = this.progress.save, i = gear.worn[s], asked = i && this.shop?.work.includes(s) ? rework(i, p.level) : null;
    if (!i || !asked || gear.parts < asked.parts || p.coins < asked.coins) return false;
    gear.parts -= asked.parts; p.coins -= asked.coins; i.level = p.level;
    this.strengthen();
    this.emit({ type: 'worn', item: i });
    return true;
  }
  /** what lies on the smith's counter: one of each, new with every level and every ten minutes */
  private shelf: { key: string; items: Item[] } | null = null;
  private get stock(): Item[] {
    const { level } = this.progress.save, key = `${level} ${Math.floor(this.save.seconds / 600)}`;
    if (this.shelf?.key !== key) this.shelf = { key, items: SLOTS.filter((s) => s !== 'bow' || level >= 2).map((s) => roll(this.loot, this.save.gear, level, [35, 50, 15, 0], s)) };
    return this.shelf.items;
  }
  private tier(): number { const p = this.progress.save; return expectedTier(p.level) + p.edge * EDGE.tier; }
  /** the ground at a name */
  at(name: string): Vec {
    let p = this.ground.get(name);
    if (!p) this.ground.set(name, (p = groundOf(name, this.nav)));
    return p;
  }

  // ---------------------------------------------------------------- one tick
  tick(c: FightControls, look: Look): void {
    this.time += M.tick;
    this.save.seconds += M.tick;
    this.turned = 0;
    const { fighter } = this.fight;
    if (this.framed) { this.prompt = null; this.fight.tick(QUIET, look); } else if (this.shop) { this.prompt = null; if (c.consume('interact', 0.2)) this.leave(); this.fight.tick(QUIET, look); if (this.fight.fighting) this.shop = null; } else if (this.box) { this.talk(c); this.fight.tick(QUIET, look); } else { this.offer(c, look); this.fight.tick(this.chapter?.trolley.controls(c) ?? c, look); }
    if (this.box && this.fight.fighting) this.shut();

    if (!this.chapter) this.dens.tick();
    this.folk.tick(this.hero.pos, this.fight.foes.filter((f) => f.alive && f.awake).map((f) => f.pos));
    this.chapter?.tick(look);
    this.bestiary?.tick();
    this.directions.tick();
    this.moments.tick();
    this.passing.tick();
    this.speak();
    if ((this.noteT -= M.tick) <= 0) this.note = null;

    if (fighter.down) {
      if (this.downFor === 0) { this.downs++; this.shut(); this.queue = []; this.emit({ type: 'down' }); }
      if ((this.downFor += M.tick) > DOWN) { if (this.progress.save.buns > 0) this.bun(); else this.getUp(); }
      return;
    }
    this.downFor = 0;
    if (this.fight.fighting) this.foughtAt = this.time;
    if (this.hero.st === 'vault') this.hookedAt = this.time;
    this.log.tick(this.facts());
    if ((this.streetT -= M.tick) <= 0) { this.streetT = STREET; this.walked(); this.meetTrain(); }
  }
  /** between the hero's own move and the foes': the order core/rides.ts asks for */
  private moved(): void {
    this.turned = this.rides.tick(this.hero) + (this.chapter?.trolley.moved() ?? 0);
    this.chapter?.archive.moved();
    const { x, y, z } = this.hero.pos;
    // (a nudge out of a crease is nobody's news)
    if (this.rescue.tick(this.framed) && Math.hypot(this.hero.pos.x - x, this.hero.pos.y - y, this.hero.pos.z - z) > 2) this.say('Back on solid ground');
    this.offTop();
    this.connections?.sync(this.log.save.flags);
    if (this.rides.news) { this.say(`Open now: ${this.rides.news}`); this.rides.news = null; }
  }
  /** the train whose roof they were on, and the platform it last stood at */
  private top: { r: Ride; at: Vec } | null = null;
  private stood = 0;
  private upT = 0;
  /** An open landing takes a roof rider back into the city. An empty drop returns them to the last platform. */
  private offTop(): void {
    const on = this.rides.carrying, h = this.hero, last = this.top;
    if (on?.onTop) {
      const landing = on.at !== null && this.canLandAt(on, on.at) ? on.at : null;
      // (there are beams over the rail on the other ways: the driver goes with nobody up there but after the thief)
      if (landing !== null && !this.moments.roof?.goes && !this.fight.train.active) { on.dwell({ least: 2 }); if ((this.upT += M.tick) > 2.5) { this.upT = -9; this.say('Step down. The train waits for you'); } } else this.upT = 0;
      // (the platform they came from; once it stands at another, that one)
      const i = landing ?? (last?.r === on ? null : this.nearestStop(on)), place = i === null ? null : handCity()?.places.find((p) => p.name === on.spec.stops[i].id);
      if (place) this.top = { r: on, at: this.at(known(`${place.id}:platform`) ? `${place.id}:platform` : `${place.id}:station`) };
      return;
    }
    if (!last) return;
    const rail = last.r.cars.map((c) => c.pose).reduce((a, b) => (Math.hypot(b.x - h.pos.x, b.z - h.pos.z) < Math.hypot(a.x - h.pos.x, a.z - h.pos.z) ? b : a));
    // Jumping can leave one grounded tick on the moving car. Wait for a
    // stable touchdown before deciding whether there is a way off a ledge.
    this.stood = h.grounded ? this.stood + M.tick : 0;
    const landed = this.stood > .5;
    if (on) { this.top = null; this.stood = 0; return; }
    if (landed || h.pos.y < rail.y - FELL) {
      if (this.chapter && (h.st === 'zip' || h.st === 'vault')) return;
      this.top = null;
      this.stood = 0;
      if (landed) {
        if (!this.chapter || this.nav.nearest(h.pos, 4)) return;
      } else if (this.chapter && this.roofLanding()) return;
      h.teleport({ x: last.at.x, y: last.at.y + M.bodySkin, z: last.at.z }); this.rescue.placed();
      this.say('Back on the platform');
    }
  }
  private roofLanding(): boolean {
    const { pos, vel, st } = this.hero, { phys } = this.fight;
    for (const seconds of st === 'glide' ? [0, 0.5, 1.25] : [0]) {
      const x = pos.x + vel.x * seconds, z = pos.z + vel.z * seconds;
      const hit = phys.cast(x, pos.y + .15, z, 0, -1, 0, RAIL_DROP, G_WORLD);
      if (!hit || hit.ny < .6) continue;
      const y = pos.y + .15 - hit.t;
      // A facade outside the street plan can catch the fall but leave the
      // rider stranded. Keep every district eligible, including stops that
      // don't yet have passenger service, if there's a route off the roof.
      if (isOpenGround(phys, x, y, z) && this.nav.nearest({ x, y, z }, 4)) return true;
    }
    return false;
  }
  private canUseStop(r: Ride, i: number): boolean { return !this.connections || r.spec.id !== LINE_ID || r.isOpen(i); }
  private canLandAt(r: Ride, i: number): boolean { return this.canUseStop(r, i) || r.spec.stops[i].id === DISTRICTS.square.name; }
  private nearestStop(r: Ride): number | null {
    const h = this.hero.pos;
    let best: number | null = null, far = Infinity;
    for (const [i, { at }] of r.spec.stops.entries()) {
      if (!this.canLandAt(r, i)) continue;
      const d = Math.hypot(at.x - h.x, at.z - h.z);
      if (d < far) { best = i; far = d; }
    }
    return best;
  }
  /** the story has the floor: a box, a cutscene, a counter, or a line by the way. The street keeps quiet */
  get speaking(): boolean { return !!this.box || !!this.saying || this.framed || !!this.shop; }
  say(text: string, secs = 3): void { this.note = text; this.noteT = secs; this.emit({ type: 'note', text }); }

  private facts(): Facts {
    const h = this.hero.pos;
    return {
      time: this.time, grounded: this.hero.grounded, fighting: this.fight.fighting,
      near: (at, r, dy = 2.5) => { const p = this.at(at); return Math.hypot(p.x - h.x, p.z - h.z) < r && Math.abs(p.y - h.y) < dy; },
      high: (at) => { const p = this.at(at); return h.y > p.y - 1.2 && Math.hypot(p.x - h.x, p.z - h.z) < 45; },
      hooked: this.hookedAt,
      cleared: (den) => this.chapter && den === 'dragon-vein:hawk' ? this.log.flag('hawk-yielded') : this.fight.dens.cleared(den),
      inspectionReady: this.chapter?.carriage.readyForInspection,
      finaleReady: this.chapter?.escape.readyForFinale,
      atStation: (line, station) => this.atStation(line, station),
    };
  }
  private atStation(line: string, station: string): boolean {
    const name = nameOf(station);
    if (this.connections && line === LINE_ID) {
      const train = this.rides.get(line), i = train.spec.stops.findIndex((s) => s.id === name);
      if (i < 0 || !this.canUseStop(train, i)) return false;
    }
    const r = this.rides.carrying;
    if (r) return r.spec.id === line && r.at !== null && r.spec.stops[r.at].id === name;
    const p = this.at(station), h = this.hero.pos;
    return this.hero.grounded && Math.hypot(p.x - h.x, p.z - h.z) < 9 && Math.abs(p.y - h.y) < 2.5;
  }

  /** every half second on foot: the street's name, and a place to get up at */
  private walked(): void {
    const h = this.hero.pos;
    if (!this.hero.grounded || this.rides.carrying || this.chapter?.trolley.riding) return;
    const hand = handCity(), on = hand ? hand.streetAt(h) : this.where!.at(h.x, h.y + 0.6, h.z).on;
    if (!on || !known(on)) return;
    this.street = on;
    const safe = this.rescue.lastSafe;
    if (!safe || this.fight.fighting || Math.hypot(safe.x - h.x, safe.y - h.y, safe.z - h.z) > 12 || this.fight.dens.inside(safe, CALM, WALK_PAST)) return;
    const last = this.camps[this.camps.length - 1];
    if (Math.hypot(last.at.x - safe.x, last.at.y - safe.y, last.at.z - safe.z) < 6) return;
    this.camps.push({ at: { ...safe }, on });
    if (this.camps.length > 10) this.camps.shift();
    this.save.spot = { at: { ...safe }, on };
  }
  /** seconds until the train the hero waits for is in, when they wait for one */
  get trainIn(): number | null { return this.chapter?.carriage.boarding?.eta ?? this.chapter?.escape.trainIn ?? this.rideIn; }
  private rideIn: number | null = null;
  /** who comes to a platform for a quest's train sees it come, and does not wait out a whole round */
  private ridden: Ride | null = null;
  private meetTrain(): void {
    const g = this.log.tracked()?.step.goal, to = g?.do === 'ride' && !this.riding ? this.target() : null;
    this.rideIn = null;
    // aboard, the driver does not wait for anybody else
    if (g?.do === 'ride' && this.rides.carrying?.spec.id === g.line && this.atStop) this.rides.carrying.dwell({ most: 2.5 });
    // where they get off, for the camera: it holds until they are out, though the step is done as the doors open
    if (g?.do === 'ride') {
      const r = this.rides.get(g.line), there = handCity()?.places.find((p) => g.to.startsWith(`${p.id}:`))?.name, i = r.spec.stops.findIndex((s) => s.id === there);
      r.off = i >= 0 && this.canUseStop(r, i) ? i : null; this.ridden = r;
    } else if (this.ridden && !this.riding) { this.ridden.off = null; this.ridden = null; this.waited = 0; }
    // (and at their stop he waits until they are out)
    else if (this.ridden && this.yourStop && (this.waited += M.tick) < WAITS) this.ridden.dwell({ least: 2 });
    if (g?.do !== 'ride' || !to) return;
    const r = this.rides.get(g.line), name = this.stationFor(g)?.name, i = r.spec.stops.findIndex((s) => s.id === name);
    if (i < 0) return;
    // ... and for who is on the way to it, he does
    if (r.at === i && to.left < 120) r.dwell({ least: 3 });
    if (to.left > 45) return;
    for (let before = 115; r.eta(i) > 14 && before < 420; before += 30) if (r.bring(i, before, this.hero.pos)) break;
    if (to.left < 14) this.rideIn = r.eta(i);
  }
  /** the nearest boarding platform of a ride's line */
  private stationFor(g: { line: string; to: string }): { id: string; name: string } | null {
    const h = this.hero.pos, hand = handCity();
    // (on the platform itself, where a place says where that is)
    const r = this.rides.get(g.line);
    const stops = hand ? r.spec.stops.flatMap((s, i) => {
      if (!this.canUseStop(r, i)) return [];
      const p = hand.places.find((p) => p.name === s.id && !g.to.startsWith(`${p.id}:`));
      if (!p) return [];
      const platform = `${p.id}:platform`;
      return [{ id: known(platform) ? platform : `${p.id}:station`, name: p.name }];
    }) : oldPlan().PLAN.rides.filter((r) => r.id === g.line).flatMap((r) => r.stations).filter((s) => s.id !== g.to);
    const far = (id: string): number => { const p = pointOf(id); return Math.hypot(p.x - h.x, (p.y - h.y) * 2, p.z - h.z); };
    return stops.length ? stops.reduce((a, b) => (far(b.id) < far(a.id) ? b : a)) : null;
  }
  /** up again where they fell, and the fight goes on */
  private bun(): void {
    this.progress.save.buns--;
    this.downFor = 0;
    this.fight.fighter.revive(0.6);
    this.say('The bun got you up');
    this.emit({ type: 'up' });
  }
  /**
   * Where to get up after falling at `p`: the nearest calm ground they stood on, if that is near. Else any ground near
   * enough that is off every den and from which they can walk back.
   */
  wakeAt(p: Vec): Vec {
    const off = (q: Vec): number => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), calm = (q: Vec): boolean => !this.fight.dens.inside(q, CALM);
    const camps = this.camps.map((c) => c.at).filter(calm).sort((a, b) => off(a) - off(b));
    if (camps[0] && off(camps[0]) <= WAKE) return camps[0];
    const from = this.nav.nearest(p, 6);
    // (round about first, then up and down: a stair's street is a ribbon)
    for (const r of [18, 28, 38, 48]) for (const up of [0, -7, 7, -14, 14]) for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8, q = this.nav.nearest({ x: p.x + Math.sin(a) * r, y: p.y + up, z: p.z + Math.cos(a) * r }, 5);
      if (q && off(q) <= WAKE && calm(q) && (!from || this.nav.path(q, from))) return q;
    }
    return camps[0] ?? this.camps[0].at;
  }
  private getUp(): void {
    this.downFor = 0;
    this.fight.revive(this.chapter?.escape.checkpoint?.at ?? this.chapter?.defense.checkpoint?.at ?? this.chapter?.hawk.checkpoint?.at ?? this.wakeAt(this.hero.pos));
    this.rescue.placed();
    this.emit({ type: 'up' });
  }
  /** on a train or a lift */
  get riding(): boolean { return this.rides.carrying !== null; }
  /** the stop the car under the hero goes to, or stands at */
  get stopName(): string | null {
    const r = this.rides.carrying, i = r ? r.at ?? r.to : null;
    return r && i !== null ? r.spec.stops[i].id : null;
  }
  /** they got in going the other way */
  get astray(): boolean { return !!this.rides.carrying?.astray; }
  /** ... that stands at a stop with its doors open */
  get atStop(): boolean { const r = this.rides.carrying; return !!r && r.at !== null && r.doorOpen.some((c) => c.some(Boolean)); }
  private waited = 0;
  /** ... and it is the one they wanted to get off at */
  get yourStop(): boolean { const r = this.rides.carrying; return this.atStop && r!.at === r!.off; }
  /** they stayed on past it: what it is called */
  get missed(): string | null { const r = this.rides.carrying; return r && r === this.ridden && r.off !== null && r.at !== r.off && this.log.tracked()?.step.goal.do !== 'ride' ? r.spec.stops[r.off].id : null; }
  /** where the open door is, as they look now */
  get door(): string {
    const r = this.rides.carrying, h = this.hero.pos, { yaw } = this.fight.look;
    if (!r || r.aboard === null) return '';
    const car = r.cars[r.aboard].pose, d = r.spec.car.doors.filter((_, i) => r.doorOpen[r.aboard!][i]).map((b) => fromCar(car, { x: b.x, y: b.y, z: b.z })).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
    if (!d) return '';
    const off = angDiff(Math.atan2(-Math.sin(yaw), -Math.cos(yaw)), Math.atan2(d.x - h.x, d.z - h.z));
    return Math.abs(off) < 0.6 ? 'straight ahead' : Math.abs(off) > 2.5 ? 'behind you' : off > 0 ? 'on the left' : 'on the right';
  }
  /** a few seconds after the last blow, and never while somebody is after the hero */
  get mayLeave(): boolean { return !this.fight.fighting && this.time - this.foughtAt > 4 && !this.fight.fighter.down; }
  /** "Get me out of here": the middle of the last named street, or its far end when that is where they stand */
  getOut(): boolean {
    if (!this.mayLeave) return false;
    const h = this.hero.pos, street = (handCity()?.roads ?? oldPlan().PLAN.districts.flatMap((d) => d.streets)).find((s) => s.id === this.street), from = { ...h };
    const spots = street ? [0.5, 0.15, 0.85].map((t) => `${street.id}@${t}`) : [this.street];
    const to = spots.map((s) => this.at(s)).find((p) => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z) > 8) ?? this.at(spots[0]);
    this.shut();
    this.hero.teleport({ x: to.x, y: to.y + 0.05, z: to.z });
    this.rescue.placed();
    this.emit({ type: 'out', from, to: { ...to }, street: this.street });
    return true;
  }

  // ---------------------------------------------------------------- what the hero may do here
  /** the first thing in reach: somebody a quest needs, a thing to use, anybody at all */
  private offer(c: FightControls, look: Look): void {
    this.prompt = null;
    const h = this.hero.pos;
    if (this.fight.fighter.down || !this.hero.grounded || this.hero.st !== 'move') return;
    const restricted = this.fight.fighting || !!this.rides.carrying;
    if (restricted && !this.chapter) return;
    // One prompt: for the nearest thing in front of the hero. (In front of the body, or of the picture.) What their quest wants goes
    // before small talk with the same person, or with one a step nearer, and is there behind them too if nothing is in front:
    // nobody has to learn to face Conductor Pang.
    const ahead = (a: number): boolean => Math.abs(angDiff(this.hero.facing, a)) < Math.PI / 2 || Math.abs(angDiff(look.yaw + Math.PI, a)) < 1;
    const found: Offered[] = [];
    const offer = (p: Vec, reach: number, text: string, act: () => void, o: { hold?: number; small?: boolean } = {}): void => {
      const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz);
      if (d > reach || Math.abs(p.y - h.y) > 1.8) return;
      const back = d > 0.6 && !ahead(Math.atan2(dx, dz));
      if (back && o.small) return;
      found.push({ at: p, far: d + (o.small ? 1 : 0) + (back ? 10 : 0), text, hold: o.hold, act });
    };
    if (this.chapter?.trolley.riding) {
      this.chapter.trolley.offer(offer);
      return this.pickPrompt(c, found);
    }
    this.chapter?.surgery.offer(offer);
    this.chapter?.escape.offer(offer);
    this.chapter?.defense.offer(offer);
    this.chapter?.hawk.offer(offer);
    this.chapter?.archive.offer(offer);
    this.chapter?.switchPuzzle.offer(offer);
    this.chapter?.laundry.offer(offer);
    this.chapter?.carriage.offer(offer);
    this.chapter?.hunts.offer(offer);
    this.chapter?.station.offer(offer);
    if (this.rides.carrying) this.chapter?.signals.aboard(offer);
    if (restricted) return this.pickPrompt(c, found);
    this.chapter?.offer(offer);
    const tracked = this.log.tracked()?.quest, live = this.log.live().sort((a, b) => Number(b.quest === tracked) - Number(a.quest === tracked) || Number(b.begun) - Number(a.begun));
    for (const { quest, step } of live) {
      const g = step.goal;
      if (g.do === 'talk') { const b = this.folk.of(g.to); offer(b.pos, TALK, `Talk to ${b.person.name}`, () => this.open(g.to, g.say, () => this.log.talked(quest, step))); }
      if (g.do === 'shop') { const b = this.folk.of(g.to); offer(b.pos, TALK, `Buy from ${b.person.name}`, () => this.trade(g.to, b.person.name, SELLERS[g.to] ?? [])); }
      if (this.chapter && g.do === 'use' && g.at === 'dragon-gate-square:radio') continue;
      if (g.do === 'use' || g.do === 'carry') offer(this.at(g.do === 'use' ? g.at : g.to), USE, g.verb, () => { if (g.do === 'use' && g.read) this.say(g.read, 6);
        const promise = g.do==='use' && g.at==='dragon-gate-square:qiao' && this.chapter?.shan.conversation(true);
        if (promise) this.open('shan',promise.lines,()=>{ this.log.raise(promise.flag); this.log.used(quest,step); });
        else this.log.used(quest, step); }, { hold: g.do === 'use' ? g.hold : 0 });
    }
    if (known(STALL)) offer(this.at(STALL), USE, 'See what the smith has', () => this.trade(null, 'The smith', ['edge']), { small: true });
    // (nothing to say while they learn the hook: the one thing on the screen is the hook)
    const asks = this.log.tracked()?.step.goal, waits = asks?.do === 'talk' ? this.folk.of(asks.to).pos : null;
    if (asks?.do !== 'hook') for (const { pos, person } of this.folk.bodies) {
      if (this.chapter && person.id==='shan') {
        const chat=this.chapter.shan.conversation(false);
        if (chat) offer(pos,TALK-.5,chat.flag==='day-shoe'?'Rest with Shan':'Talk to Shan',
          ()=>this.open('shan',chat.lines,()=>this.log.raise(chat.flag)),{small:true});
        continue;
      }
      const sells = this.log.isDone('covered-road') ? SELLERS[person.id] : undefined, say = person.chat.find((k) => !k.flag || this.log.flag(k.flag))?.say;
      // (whoever the story waits for stands beside a counter now and then: the counter can wait)
      if (sells && waits && Math.hypot(waits.x - h.x, waits.z - h.z) < 10) continue;
      if (sells) offer(pos, TALK - 0.5, `Buy from ${person.name}`, () => this.trade(person.id, person.name, sells), { small: true });
      else if (say) offer(pos, TALK - 0.5, `Talk to ${person.name}`, () => this.open(person.id, say, () => {}), { small: true });
    }
    this.pickPrompt(c, found);
  }
  private pickPrompt(c: FightControls, found: Offered[]): void {
    // (a press that was meant for the last words of a talk does not begin the next one)
    if (!found.length || this.time - this.closedAt < REST) return;
    const { at, text, hold = 0, act } = found.reduce((a, b) => (b.far < a.far ? b : a));
    const p = this.prompt = { text, hold, held: 0, act }, pressed = c.consume('interact', .2);
    if (!hold || !c.isHeld('interact')) {
      this.holding = null;
      if (pressed && !hold) act();
      return;
    }
    const old = this.holding;
    // An uninterrupted hold belongs to one physical action, even when there is another within reach.
    if (pressed) this.holding = { at, text, start: this.time, seen: this.time, done: false };
    else if (old && (old.text !== text || this.time - old.seen > 1.5 * M.tick || Math.hypot(at.x - old.at.x, at.y - old.at.y, at.z - old.at.z) > .6)) this.holding = null;
    const active = this.holding;
    if (!active) return;
    active.seen = this.time;
    active.at = at;
    // Controls run on fixed ticks. Subtracting two accumulated clocks
    // made 36 complete steps at the feeder read as 0.599999999999998 s.
    const elapsed = Math.round((this.time - active.start) / M.tick);
    const required = Math.ceil(hold / M.tick - 1e-9);
    p.held = Math.min(1, elapsed / required);
    if (p.held >= 1 && !active.done) { active.done = true; act(); }
  }
  visit(seller: ChapterSeller): void {
    if (!this.chapter || this.fight.fighting || this.framed || this.box || this.shop) return;
    if (!districtShop(this, seller)) return;
    const vendor = VENDORS[seller], stock = chapterStock(this.save.gear, this.progress.save.level, this.log.save.flags, seller, this.save.seconds);
    this.trade(vendor.who, vendor.name, vendor.wares, stock, vendor.work);
    if (vendor.greeting) this.speakLine(vendor.greeting);
  }
  private trade(who: PersonId | null, name: string, wares: readonly WareId[], stock = who ? null : this.stock, work: readonly Slot[] = stock ? SLOTS : []): void {
    this.shop = { who, name, wares, stock, work, sales: [] };
    this.saying = null; this.queue = []; this.hush?.();
  }
  /** what the hero hands over the money for; false when it cannot be */
  buy(id: WareId): boolean {
    if (!this.shop?.wares.includes(id) || !buy(this.progress.save, id)) return false;
    this.strengthen();
    this.emit({ type: 'bought', ware: id, name: WARES[id].name });
    return true;
  }
  /** away from the counter */
  leave(): void { const who = this.shop?.who; this.shop = null; this.closedAt = this.time; if (who) this.log.shopped(who); }

  /** somebody with something new to ask of the hero */
  wants(id: PersonId): boolean { return this.log.live().some((l) => !l.begun && l.step.goal.do === 'talk' && l.step.goal.to === id); }

  // ---------------------------------------------------------------- talk
  private open(who: PersonId | null, beats: readonly Beat[], done: () => void, scene: SceneId | null = null): void {
    this.saying = null; this.queue = [];
    this.box = { who, now: null, choices: null, pick: 0, age: 0, left: [...beats], done, scene };
    this.next();
  }
  private next(): void {
    const b = this.box!, beat = b.left.shift();
    b.age = 0; b.choices = null; b.pick = 0;
    if (!beat) { this.box = null; this.closedAt = this.time; this.hush?.(); return b.done(); }
    if (typeof beat === 'object' && 'if' in beat) { b.left.unshift(...(this.log.flag(beat.if) ? beat.say : beat.or ?? [])); return this.next(); }
    if (typeof beat === 'object') {
      b.choices = beat.choose;
      // The choice was kept even if the spoken response was interrupted.
      const made = beat.choose.findIndex(c => c.flag && this.log.flag(c.flag));
      if (made >= 0) this.choose(made);
      return;
    }
    b.now = words(beat);
    const p = PEOPLE.find((x) => x.id === b.now!.who);
    if (p) b.who = p.id; // the camera turns to whoever speaks
    this.voice?.(b.now);
    this.emit({ type: 'line', words: b.now, aloud: true });
    const after = b.left[0];
    if (after) this.emit({ type: 'soon', lines: typeof after === 'string' ? [after] : 'if' in after ? [...after.say, ...(after.or ?? [])].slice(0, 2) : after.choose.map((x) => x.say) });
  }
  /** a choice, by its place in the list: the page's buttons call this too */
  choose(i: number): void {
    const b = this.box, c = b?.choices?.[i];
    if (!b || !c) return;
    if (c.flag) this.log.raise(c.flag);
    b.left.unshift(c.say, ...(c.then ?? []));
    this.next();
  }
  /** the stick goes up and down the choices; use, jump or cut goes on */
  private stuck = false;
  private talk(c: FightControls): void {
    const b = this.box!;
    this.prompt = null;
    b.age += M.tick;
    const on = [c.consume('interact', 0.2), c.consume('jump', 0.2), c.consume('attack', 0.2)].some(Boolean);
    if (b.choices) {
      const push = Math.abs(c.move.y) > 0.6 ? -Math.sign(c.move.y) : Math.abs(c.move.x) > 0.6 ? Math.sign(c.move.x) : 0;
      if (push && !this.stuck) b.pick = (b.pick + push + b.choices.length) % b.choices.length;
      this.stuck = push !== 0;
      if (on && b.age > 0.3) this.choose(b.pick);
    } else if (on && b.age > 0.25) this.next();
  }
  /** on with it: a tap on the box */
  press(): void { if (this.box && !this.box.choices && this.box.age > 0.25) this.next(); }
  /** broken off: nothing in it counts, and it can be had again */
  private shut(): void { if (this.box?.scene) this.log.sceneOff(this.box.scene); if (this.box) this.hush?.(); this.box = null; }

  private speak(): void {
    if (this.box || this.held && !this.saying || this.framed) return;
    if (this.shop) {
      // The customer hears the shopkeeper over the open counter. Street
      // chatter waits until they step away.
      if (this.saying && (this.sayT -= M.tick) <= 0) this.saying = null;
      return;
    }
    this.calls();
    if (this.saying && (this.sayT -= M.tick) > 0) return;
    this.speakLine(this.queue.shift());
  }
  private speakLine(l?:LineRef):void {
    // Check the world again at the first word. A fast courier can already
    // have opened the door or left Shan's hearing while a line was waiting.
    while ((l === 'seven.spare' && this.log.flag('second-latch')) ||
           (l === 'shan.radio2' && (this.saying?.id !== 'radio.square-b' || !this.chapter?.shan.canAnswerRadio()))) {
      l = this.queue.shift();
    }
    this.saying = l ? words(l) : null;
    if (!this.saying) return;
    this.sayT = this.voice ? Math.max(1.5, this.voice(this.saying) + 0.35) : this.saying.secs;
    if (this.queue[0]) this.emit({ type: 'soon', lines: [this.queue[0]] });
    this.emit({ type: 'line', words: this.saying, aloud: false });
  }

  // ---------------------------------------------------------------- what happened
  private prepare(step: Step): void {
    if (this.chapter) return this.chapter.prepare(step);
    if (step.goal.do === 'go' && step.goal.race) this.dens.race(step.goal.at, step.goal.race);
    if (step.goal.do === 'fight') this.dens.need(step.goal.den);
  }
  private quested(e: QuestEvent): void {
    if (e.type === 'quest_done') {
      const xp = this.chapter ? chapterCompletionXp(this.log.quests, e.quest.id, this.progress.totalXp) : e.quest.xp;
      if (this.chapter) (this.log.save.paidXp ??= {})[e.quest.id] = xp;
      this.emit(e);
      this.win(e.quest.coins);
      this.gain(xp);
      return;
    }
    this.emit(e);
    if (e.type === 'step') { this.prepare(e.step); this.queue.push(...(e.step.start ?? [])); }
    if (e.type === 'step_done') {
      this.win(e.step.coins ?? 0); this.gain(e.step.xp ?? 0);
      this.queue.push(...(e.step.end ?? []));
      const g = e.step.goal, won = g.do === 'go' && !!g.race && !this.fight.dens.of(g.at).some((f) => f.first);
      if (e.brisk || won) { this.win(15); this.say('First down the stairs'); }
    }
    if (e.type === 'scene') this.scene(e.id, e.quest, e.step);
  }
  private scene(id: SceneId, _quest: Quest, step: Step): void {
    if (step.goal.do !== 'scene') return;
    if (this.playScene?.(id)) return;
    // nobody plays it yet: its lines, in the box. One without a place is a voice from far off and stops nobody
    if (step.goal.at) this.open(null, step.goal.say, () => this.log.sceneOver(id), id);
    else { this.queue.push(...step.goal.say); this.log.sceneOver(id); }
  }
  /** from the scene player: seen to its end or skipped, or broken off */
  sceneOver(id: SceneId, seen: boolean): void { if (seen) this.log.sceneOver(id); else this.log.sceneOff(id); }

  // ---------------------------------------------------------------- on the way (game/moments.ts)
  /** said by the way, when whoever is speaking is done */
  /** `now`: before whatever else is waiting, and over a loudspeaker if one is on */
  hushStreet(): void {
    this.queue.length = 0;
    if (this.saying) { this.saying = null; this.hush?.(); this.sayT = 0; }
  }
  hushPartner(): void {
    this.queue = this.queue.filter((l) => !l.startsWith('shan.') && !l.startsWith('qiao.') && !l.startsWith('you.'));
    if (this.saying && ['shan', 'qiao'].includes(this.saying.who)) { this.saying = null; this.hush?.(); this.sayT = 0; }
  }
  /** Finish the line in progress and give the requested exchange priority
   * over chatter. A pending answer can stay with its question. */
  recording(lines: readonly LineRef[], after?: LineRef): void {
    if (!lines.length) return;
    if (Object.hasOwn(CALL_LINES,lines[0])) this.queue = queueCall(this.queue,this.saying?.id,lines);
    else this.queue.splice(after ? this.queue.indexOf(after)+1 : 0, 0, ...lines);
    if (!this.saying && !this.box && !this.framed && !this.shop) this.speakLine(this.queue.shift());
  }
  bark(id: LineRef, now = false): void {
    if (!now) { this.queue.push(id); return; }
    this.queue.unshift(id);
    if (this.saying?.id.startsWith('ma.')) { this.sayT = 0; this.hush?.(); }
  }
  earn(coins: number): void { this.win(coins); }
  /** people near look at it (the street sees to that) */
  startle(at: Vec, secs?: number): void { this.emit({ type: 'startle', at, secs }); }
  /** ... that they cannot help hearing */
  ringBell(at: Vec): void { this.emit({ type: 'bell', at: { ...at } }); }
  train(at: Vec): void { this.emit({ type: 'train', at: { ...at } }); }
  private win(coins: number): void { if (coins > 0) { this.progress.save.coins += coins; this.emit({ type: 'coins', n: coins }); } }
  private gain(xp: number): void {
    if (xp <= 0) return;
    this.emit({ type: 'xp', n: xp });
    for (const grown of this.progress.gain(xp)) {
      this.strengthen();
      this.emit({ type: 'level', grown });
    }
  }
  /** what a foe has on them */
  private fell(foe: Foe): void {
    const coins = Progress.purse(foe.level, !!foe.kind.elite, this.fight.rng.next()), { gear } = this.save, rank: Rank = (foe as { rank?: Rank }).rank ?? (foe.kind.elite ? 'elite' : foe.rare ? 'rare' : 'common');
    const left = drop(this.loot, gear, { level: foe.level, rank }, this.progress.save.level, !!this.chapter), full = !!left.item && !stow(gear, left.item);
    gear.parts += left.parts;
    this.emit({ type: 'loot', at: { ...foe.pos }, coins, parts: left.parts, item: left.item, full });
    this.win(coins);
  }
  private fought(e: FightEvent): void {
    if (e.type === 'kill' && e.credited) { this.gain(e.xp); this.fell(e.foe); }
    if (e.type === 'wake') for (const { quest, step } of this.log.live()) {
      const g = step.goal;
      if (g.do === 'fight' && g.den === e.den && g.taunt && !this.told.has(quest.id + g.den)) { this.told.add(quest.id + g.den); this.queue.push(g.taunt); }
    }
  }

  // ---------------------------------------------------------------- where to
  /** where the tracked step points */
  /** nothing left of the main line that is built: what is left is to walk about */
  get over(): boolean { const { log } = this; return !log.quests.some((q) => q.main && (log.open(q) || log.step(q.id))); }
  target(): Target | null {
    const t = this.log.tracked();
    if (!t) return null;
    // (looked up four times a second: the way changes slowly, and the page asks every frame)
    // The escape changes instructions at each landing and district boundary.
    // Do not show a distance left over from the previous destination.
    const goal = t.step.goal;
    const escape = goal.do === 'activity' && goal.id === 'escape' && !this.riding
      ? this.chapter?.escape.objective : null;
    // The waiting mark moves into the carriage as soon as its doors open.
    const board = this.chapter?.carriage.boarding;
    const key = `${t.quest.id}/${escape?.text ?? board?.text ?? t.step.text}/${this.rising}`;
    // (in the air there is no floor to start from: it holds still until they land, or have been up there for long)
    if (this.shown?.key === key && Math.abs(this.time - this.shown.t) < (this.hero.grounded || this.rising ? 0.25 : 2.5)) return this.shown.to;
    const at = escape?.at ?? this.aim(t.step), h = this.hero.pos;
    let to: Target | null = null;
    if (at) {
      // (aboard there is no way on foot, and to look for one is to look through the whole city)
      const way = t.step.goal.do === 'hook' || (t.step.goal.do === 'carriage' && Math.hypot(h.x - at.x, h.y - at.y, h.z - at.z) < 4.5) || this.riding || this.leaping || (this.rising && !this.hero.grounded) ? { at, left: Math.hypot(at.x - h.x, at.y - h.y, at.z - h.z), stairs: true } : this.ways.to(h, at, this.nav);
      to = { at, go: this.inSight(h, way.at), left: way.left, dist: Math.hypot(at.x - h.x, at.y - h.y, at.z - h.z), up: way.stairs ? at.y - h.y : 0 };
    }
    this.shown = { key, t: this.time, to };
    return to;
  }
  /** the mark is not put behind a wall, a pillar or a floor: then it stands nearer, where the hero can see it */
  inSight(h: Vec, at: Vec): Vec {
    const dx = at.x - h.x, dy = at.y - h.y, dz = at.z - h.z;
    const rise = dy - .2, l = Math.hypot(dx, rise, dz);
    if (l < 4) return at;
    const hit = this.fight.phys.cast(h.x, h.y + 1.6, h.z, dx / l, rise / l, dz / l, l, G_WORLD);
    if (!hit || hit.t > l - 1) return at;
    const t = Math.max(2.6, hit.t - 1) / l, q = { x: h.x + dx * t, y: h.y + dy * t, z: h.z + dz * t };
    return this.nav.nearest(q, 2.5) ?? at;
  }
  /** The way to the goal as the maps draw it: on foot, over the floor, and from a platform on by the train to the stop of that name. The same way the mark stands on */
  route(): { at: Vec; walk: readonly Vec[]; ride: { from: Vec; stop: string } | null } | null {
    const to = this.target(), g = this.log.tracked()?.step.goal;
    if (!to || !g) return null;
    if (g.do === 'hook') return { at: to.at, walk: [], ride: null };
    const ride = g.do === 'ride' && g.line === LINE_ID ? { from: this.riding ? this.hero.pos : to.at, stop: g.to.split(':')[0] } : null;
    return { at: to.at, walk: this.riding || !this.hero.grounded ? [] : this.ways.line(this.hero.pos, this.nav) ?? [], ride };
  }
  /** what the box says: the step, or what is left of it here. Kept until they are well away again */
  get words(): string | null {
    const t = this.log.tracked(), c = t?.step.close;
    const board = this.chapter?.carriage.boarding;
    if (board?.text) return board.text;
    if (t?.step.goal.do === 'fight' && t.step.goal.den === 'dragon-vein:hawk') return this.chapter?.hawk.objective?.text ?? t.step.text;
    if (t?.step.goal.do === 'activity') return this.chapter?.objective(t.step.goal.id)?.text ?? t.step.text;
    // (once they ride, what there was to do on the platform is done)
    if (!t || !c || (t.step.goal.do === 'ride' && this.riding)) return t?.step.text ?? null;
    const h = this.hero.pos, p = this.at(c.at), far = Math.hypot(h.x - p.x, (h.y - p.y) * 2, h.z - p.z), key = `${t.quest.id}/${t.step.text}`;
    if (far < c.m) this.closeTo = key; else if (far > c.m * 4) this.closeTo = null;
    return this.closeTo === key ? c.text : t.step.text;
  }
  private closeTo: string | null = null;
  /** over the platform: on its roof, or on the train's */
  get high(): boolean { const m = this.moments.roof; return !!this.rides.carrying?.onTop || (!!m && m.state !== 'wait' && this.hero.pos.y > m.m.from[1] + 3); }
  /** whoever waits at the end of the step calls out, once (not over somebody's talk, and not in a fight) */
  private calls(): void {
    const t = this.log.tracked(), c = t?.step.call;
    if (!t || !c || this.box || this.saying || this.queue.length || this.fight.fighting || this.told.has(`${t.quest.id} ${c.say}`)) return;
    const to = this.aim(t.step), h = this.hero.pos;
    if (!to || Math.hypot(to.x - h.x, (to.y - h.y) * 1.5, to.z - h.z) > c.m) return;
    this.told.add(`${t.quest.id} ${c.say}`); this.queue.push(c.say);
  }
  /** on the edge this step is glided down from, or in the air off it: where it goes */
  get leaping(): Vec | null {
    const g = this.log.tracked()?.step.goal;
    if (g?.do === 'activity' && g.id === 'escape' && this.chapter?.escape.rising === 'over')
      return this.chapter.escape.landing;
    if (g?.do !== 'go') return null;
    if (g.up) return this.rising === 'over' ? this.at(g.at) : null;
    if (!g.leap) return null;
    const to = this.at(g.at), h = this.hero.pos, e = this.at(g.leap);
    const off = this.hero.grounded ? Math.hypot(h.x - e.x, h.y - e.y, h.z - e.z) < BRINK : Math.hypot(h.x - to.x, h.z - to.z) < Math.hypot(e.x - to.x, e.z - to.z) + BRINK;
    return off && h.y > to.y + 1 ? to : null;
  }
  /** a step that goes up on rising air: still under it on foot, in it, or over its end and off it */
  get rising(): 'under' | 'in' | 'over' | null {
    const g = this.log.tracked()?.step.goal;
    if (g?.do === 'activity' && g.id === 'escape') return this.chapter?.escape.rising ?? null;
    if (g?.do !== 'go' || !g.up) return null;
    const { pos: h, grounded } = this.hero, u = this.at(g.up), to = this.at(g.at);
    // (who takes the stair is not sent back down)
    if (grounded) return h.y < u.y + 10 ? 'under' : null;
    return h.y > to.y + CLEARS ? 'over' : this.place.rising(h) ? 'in' : h.y < u.y + 10 ? 'under' : null;
  }
  private aim({ goal: g }: Step): Vec | null {
    switch (g.do) {
      // (who took the stair is past the edge, and is not sent back up to it)
      case 'go': if (g.up && this.rising === 'under') return this.at(g.up);
        return this.at(g.leap && !this.leaping && this.hero.pos.y > (this.at(g.at).y + this.at(g.leap).y) / 2 + 4 ? g.leap : g.at);
      case 'use': case 'look': return this.at(g.at);
      case 'height': return this.at(g.as);
      case 'hook': {
        if (this.hero.hook) return this.hero.hook;
        // (none in reach: to the nearest there is)
        const h = this.hero.pos, over = (r: number): Vec[] => this.place.anchors.near({ x: h.x, y: h.y + 6, z: h.z }, r).filter((a) => a.y > h.y + 3), near = over(20), up = near.length ? near : over(70);
        return up.length ? up.reduce((a, b) => (Math.hypot(b.x - h.x, b.z - h.z) < Math.hypot(a.x - h.x, a.z - h.z) ? b : a)) : null;
      }
      case 'carry': return this.at(g.to);
      case 'talk': case 'shop': return this.folk.of(g.to).pos;
      case 'fight': {
        if (g.den === 'dragon-vein:hawk' && this.chapter?.hawk.objective) return this.chapter.hawk.objective.at;
        const b = this.fight.dens.box(g.den); return b && { x: (b.min.x + b.max.x) / 2, y: b.min.y + 1.5, z: (b.min.z + b.max.z) / 2 }; }
      case 'activity': return this.chapter?.objective(g.id)?.at ?? null;
      case 'carriage': return this.chapter?.carriage.aim ?? this.at('through-tower-station:platform');
      case 'scene': if (g.id === 'the-last-car') return this.chapter?.escape.objective?.at ?? null;
        if (g.id === 'carriage-three') return this.chapter?.carriage.aim ?? null;
        return g.at ? this.at(g.at) : null;
      case 'ride': {
        if (this.rides.carrying) return this.at(g.to);
        const station = this.stationFor(g);
        return station ? this.at(station.id) : null;
      }
    }
  }
}
