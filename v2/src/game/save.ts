// The game kept between visits: one save, in the browser, written as they play. Nothing read back is believed until
// it is checked, because three things change under a save: people's browsers, the quests, and the shape of the city.
// So a step is kept with its words (steps may be put in before it), what is carried is worked out again from the
// quests, and where they stood is a point only while that District is as it was, and a name after that.
import { MEMORY } from '../chapter/chapter';
import { readTrolley } from '../chapter/trolley';
import { readStepsFire } from '../chapter/steps-fire';
import { readFishPump } from '../chapter/fish-pump';
import { readEscape } from '../chapter/escape';
import { readDefense } from '../chapter/defense';
import { readHeat, readSurge } from '../chapter/heat';
import { readBattery } from '../chapter/battery';
import { readBestiary } from '../chapter/bestiary';
import { readChallengeTimes } from '../chapter/challenges';
import { readArchive } from '../chapter/archive';
import { readKite } from '../chapter/kite';
import { readStation } from '../chapter/station';
import { readHunts } from '../chapter/hunts';
import { readBlackout } from '../chapter/blackout';
import { CHAPTER } from '../chapter/campaign';
import { CONNECTION_FLAGS, districtAt, districtOpen } from '../chapter/connections';
import { readContracts } from '../chapter/contracts';
import { LAUNDRY_FLAGS, readLaundryBest } from '../chapter/laundry';
import { readSwitch, SWITCH_FLAGS } from '../chapter/switch';
import { heldPlan } from '../city/held';
import { readWeapons } from '../combat/loadout';
import type { Vec } from '../core/hook';
import type { Nav } from '../foes/nav';
import { MAIN } from '../quests/main';
import { PLACES } from '../quests/places';
import { SIDES } from '../quests/sides';
import type { Quest } from '../quests/types';
import { MOMENT_FLAGS } from './moments';
import { readGear } from './items';
import { EDGE, newProgress, NEXT, TOP_LEVEL } from './progress';
import { POCKET } from './shop';
import { freshSave, START, type GameSave } from './state';
import { groundOf, handCity, known, placeOf } from './where';

export const KEY = 'nine-dragon.v2.save', VERSION = 1;
interface File { v: number; at: number; state: unknown; /** the words of each step in state.quests.on */ steps: Record<string, string>; /** the shape of the District they stood in */ shape: string }
export interface Loaded { save: GameSave; /** the point they stood at still means what it did */ sure: boolean }

const LEGACY: readonly Quest[] = [...MAIN, ...SIDES];
const all = (): readonly Quest[] => handCity()?.stack ? CHAPTER : LEGACY;
const districtId = (on: string): string => placeOf(on).split('/')[0];
/** changes whenever a street or a place of that District does */
export function shapeOf(on: string): string {
  const id = districtId(on), d = heldPlan()?.PLAN.districts.find((x) => x.id === id), s = handCity()?.shapeOf(on) ?? (d ? JSON.stringify([d.streets.map((x) => [x.id, x.path]), d.places.map((x) => [x.id, x.y, x.poly])]) : '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

export function write(s: GameSave, now = Date.now()): string {
  const steps: Record<string, string> = {};
  for (const [id, n] of Object.entries(s.quests.on)) { const step = all().find((q) => q.id === id)?.steps[n]; if (step) steps[id] = step.text; }
  return JSON.stringify({ v: VERSION, at: now, state: s, steps, shape: shapeOf(s.spot.on) } satisfies File);
}

type Bag = Record<string, unknown>;
const bag = (x: unknown): Bag => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Bag) : {});
const num = (x: unknown, lo: number, hi: number, or: number): number => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : or);
const int = (x: unknown, lo: number, hi: number, or: number): number => Math.floor(num(x, lo, hi, or));
const strings = (x: unknown): string[] => [...new Set(Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : [])];

/** no city reaches so far (m): the search for ground round a point beyond would never end */
const FAR = 1e5;
/** 'newer': a later build wrote it, so it is to be left alone. Null: nothing there that can be used. */
export function read(raw: string | null): Loaded | 'newer' | null {
  if (!raw) return null;
  let file: Bag;
  try { file = bag(JSON.parse(raw)); } catch { return null; }
  if (typeof file.v !== 'number') return null;
  if (file.v > VERSION) return 'newer';
  if (file.v !== VERSION || !file.state || typeof file.state !== 'object' || Array.isArray(file.state)) return null;
  const s = bag(file.state), p = bag(s.progress), q = bag(s.quests), on = bag(q.on), steps = bag(file.steps), spot = bag(s.spot), at = bag(spot.at);
  const save = freshSave(), fresh = newProgress();

  const level = int(p.level, 1, TOP_LEVEL, fresh.level);
  const coinLimit = handCity()?.stack ? Number.MAX_SAFE_INTEGER : 99999;
  save.progress = { level, xp: level >= TOP_LEVEL ? 0 : int(p.xp, 0, NEXT[level - 1] - 1, 0), coins: int(p.coins, 0, coinLimit, 0), edge: int(p.edge, 0, EDGE.price.length, 0), lining: int(p.lining, 0, 3, 0), buns: int(p.buns, 0, POCKET, 0) };
  const bankedXp = int(p.bankedXp, 0, Number.MAX_SAFE_INTEGER, 0);
  if (bankedXp > 0) save.progress.bankedXp = bankedXp;

  save.seconds = num(s.seconds, 0, 1e9, 0);
  save.gear = readGear(s.gear, save.seconds);
  if (handCity()?.stack) {
    save.weapons = readWeapons(s.weapons, level, true);
    save.bestiary = readBestiary(s.bestiary, save.seconds);
    save.challengeTimes = readChallengeTimes(s.challengeTimes);
  }

  save.quests.done = strings(q.done).filter((id) => all().some((x) => x.id === id));
  const flags = new Set(strings(q.flags)), real = new Set<string>(), carry = new Set<string>();
  for (const x of all()) {
    const done = save.quests.done.includes(x.id), saved = on[x.id];
    let n = done ? x.steps.length : 0;
    if (!done && typeof saved === 'number') {
      const named = x.steps.map((st, i) => (st.text === steps[x.id] ? i : -1)).filter((i) => i >= 0);
      // the step with those words, the nearest one when two have them; else the quest from its beginning
      n = named.length ? named.reduce((a, b) => (Math.abs(b - saved) < Math.abs(a - saved) ? b : a)) : 0;
      save.quests.on[x.id] = n;
    }
    x.steps.forEach((st, i) => {
      if (st.goal.do === 'talk') for (const b of st.goal.say) if (typeof b !== 'string' && 'choose' in b) for (const c of b.choose) if (c.flag) real.add(c.flag);
      if (st.flag) real.add(st.flag);
      if (i >= n) return;
      if (st.flag) flags.add(st.flag);
      if (st.takes) carry.delete(st.takes);
      if (st.gives) carry.add(st.gives);
    });
  }
  // (and what happened on the way, which is nobody's quest)
  if (handCity()?.stack) for (const f of [...MEMORY, ...CONNECTION_FLAGS, ...SWITCH_FLAGS, ...LAUNDRY_FLAGS]) real.add(f);
  for (const f of MOMENT_FLAGS) real.add(f);
  save.quests.flags = [...flags].filter((f) => real.has(f));
  if (handCity()?.stack) {
    save.switch = readSwitch(s.switch, flags.has('switch-lit'));
    save.laundryBest = readLaundryBest(s.laundryBest);
    const paid = bag(q.paidXp);
    for (const quest of CHAPTER) {
      const xp = paid[quest.id];
      if (save.quests.done.includes(quest.id) && typeof xp === 'number' && Number.isSafeInteger(xp) && xp >= 0) {
        (save.quests.paidXp ??= {})[quest.id] = xp;
      }
    }
  }
  save.quests.carry = [...carry] as GameSave['quests']['carry'];
  save.quests.tracked = typeof q.tracked === 'string' && q.tracked in save.quests.on ? q.tracked : null;

  save.lifts = strings(s.lifts);
  if (handCity()?.stack && s.contracts) save.contracts = readContracts(s.contracts, save.seconds);
  if (handCity()?.stack && s.fishPump) save.fishPump = readFishPump(s.fishPump, save.seconds);
  if (handCity()?.stack && s.escape) save.escape = readEscape(s.escape);
  if (handCity()?.stack && s.defense) save.defense = readDefense(s.defense);
  if (handCity()?.stack && s.heat) save.heat = readHeat(s.heat);
  if (handCity()?.stack && s.surge) save.surge = readSurge(s.surge, save.seconds);
  if (handCity()?.stack && s.battery) save.battery = readBattery(s.battery, save.seconds);
  if (handCity()?.stack && s.archive) save.archive = readArchive(s.archive);
  if (handCity()?.stack && s.kite) save.kite = readKite(s.kite);
  if (handCity()?.stack && s.trolley) save.trolley = readTrolley(s.trolley);
  if (handCity()?.stack && s.stepsFire) save.stepsFire = readStepsFire(s.stepsFire, save.seconds);
  if (handCity()?.stack && s.station) save.station = readStation(s.station, save.seconds);
  if (handCity()?.stack && s.hunts) save.hunts = readHunts(s.hunts, save.seconds);
  if (handCity()?.stack && s.blackout) save.blackout = readBlackout(s.blackout, save.seconds);
  const name = typeof spot.on === 'string' ? spot.on : START, point = [at.x, at.y, at.z], whole = point.every((v) => typeof v === 'number' && Math.abs(v) < FAR);
  // a street that is gone: the heart of its District, if that still has one
  const heart = `${districtId(name)}:heart`;
  save.spot.on = known(name) ? name : heart in PLACES && known(heart) ? heart : START;
  if (whole) save.spot.at = { x: at.x as number, y: at.y as number, z: at.z as number };
  return { save, sure: whole && save.spot.on === name && file.shape === shapeOf(name) };
}

/** solid ground for them to stand on: where they were, or the name of it */
export function settleIn({ save, sure }: Loaded, nav: Nav): Vec {
  const was = save.spot.at, there = sure ? nav.nearest(was, 1.5) : null;
  const at = there && Math.abs(there.y - was.y) < 1 ? there : groundOf(save.spot.on, nav);
  const district = handCity()?.stack ? districtAt(at) : undefined;
  if (district && !districtOpen(district, save.quests.flags)) {
    const home = groundOf(START, nav);
    save.spot = { at: home, on: START };
    return home;
  }
  return at;
}

type Shelf = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const browsers = (): Shelf | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
/** at least this long between two writes nobody asked for (s) */
const EVERY = 20;

/** Each build has a live save. The playable district also keeps a verified
 * copy from before the finale. Replays never write to either slot. */
export class Keeper {
  private t = 0;
  /** nothing more is written: a newer build's save, or a game that was just thrown away */
  private shut = false;
  constructor(private readonly shelf: Shelf | null = browsers(), readonly key = KEY) {}
  load(): Loaded | null {
    let raw: string | null = null;
    try { raw = this.shelf?.getItem(this.key) ?? null; } catch { /* as if there were none */ }
    const got = read(raw);
    if (got === 'newer') { this.shut = true; return null; }
    // (what cannot be read is kept beside it, for whoever looks into it)
    if (raw && !got) try { this.shelf!.setItem(`${this.key}.bad`, raw); } catch { /* then not */ }
    return got;
  }
  private get forkKey(): string { return this.key + '.before-finale'; }
  private validFork(s: GameSave): boolean {
    const q = s.quests;
    return !!handCity()?.stack && q.done.includes('the-engineer') && !q.done.includes('forty-thousand') &&
      q.on['forty-thousand'] === 0 && !q.flags.some(f => ['open-gates', 'pursue-ma', 'last-call', 'last-train', 'order-broadcast'].includes(f));
  }
  beforeFinale(): Loaded | null {
    try {
      const fork = read(this.shelf?.getItem(this.forkKey) ?? null);
      return fork && fork !== 'newer' && this.validFork(fork.save) ? fork : null;
    } catch { return null; }
  }
  /** Called when the call to Pang begins, before a player can choose a route.
   * Check the bytes and the decoded flags. Never roll this slot forward. */
  markFinale(s: GameSave): boolean {
    if (this.shut || !this.shelf || !this.validFork(s)) return false;
    try {
      const old = this.shelf.getItem(this.forkKey);
      if (old) {
        if (read(old) === 'newer') return false;
        if (this.beforeFinale()) return true;
      }
      const value = write({ ...s, spot: { at: {x:40, y:190, z:48}, on: 'dragon-vein/V5' } });
      this.shelf.setItem(this.forkKey, value);
      return this.shelf.getItem(this.forkKey) === value && !!this.beforeFinale();
    } catch { return false; }
  }
  /** Writes it. False when it could not be. */
  keep(s: GameSave): boolean {
    this.t = 0;
    if (this.shut || !this.shelf) return false;
    try { this.shelf.setItem(this.key, write(s)); return true; } catch { return false; }
  }
  tick(dt: number, s: () => GameSave): void { if ((this.t += dt) >= EVERY) this.keep(s()); }
  /** One optional JPEG per slot. A full or private shelf must not undo a quest. */
  get print(): string | null {
    try {
      const data = this.shelf?.getItem(this.key + '.print');
      return data && data.length < 610000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(data) ? data : null;
    } catch { return null; }
  }
  expose(jpeg: string): boolean {
    if (this.shut || !this.shelf || jpeg.length >= 610000) return false;
    try { this.shelf.setItem(this.key + '.print', jpeg); return true; } catch { return false; }
  }
  /** for a new game. `last`: this page writes no more, it is about to go */
  forget(last = false): void {
    if (last) this.shut = true;
    try { this.shelf?.removeItem(this.key); this.shelf?.removeItem(this.key + '.print'); this.shelf?.removeItem(this.forkKey); } catch { /* nothing to forget */ }
  }
}
