// What the Courier can wear and carry off from a fight: five slots, four grades, and one number that counts for each slot,
// so that better or worse is seen at a glance. A thing keeps only what cannot be worked out again: what it is, its grade
// and its level. No three.js here, and no DOM: the bag draws it (game/bag.ts), the fight only hears of its Worn.
import { heroHp } from '../combat/balance';
import type { Rng } from '../core/rng';

export type Slot = 'blade' | 'bow' | 'coat' | 'boots' | 'module';
export const SLOTS: readonly Slot[] = ['blade', 'bow', 'coat', 'boots', 'module'];
export type Grade = 0 | 1 | 2 | 3;
export interface Item { /** tells two of a kind apart */ id: number; base: BaseId; grade: Grade; level: number; /** fixed price on a chapter counter listing */ asking?: number }
export interface Gear {
  worn: Partial<Record<Slot, Item>>;
  bag: Item[];
  claimBox: Item[];
  rewards: RewardId[];
  purchases: number[];
  /** game time at which the next item on a recurring listing is ready */
  restock: Record<number, number>;
  /** scrap off foes: the smith works with it, anybody buys it */ parts: number;
  /** the next thing's number */ next: number;
  /** fights since something last fell */ dry: number;
}
export const newGear = (): Gear => ({ worn: {}, bag: [], claimBox: [], rewards: [], purchases: [], restock: {}, parts: 0, next: 1, dry: 0 });
/** A full bag turns ordinary drops into parts and routes unique gear to the claim box. */
export const ROOM = 20;

export const GRADES: readonly { name: string; colour: string }[] = [
  { name: 'Plain', colour: '#b3bdbe' }, { name: 'Fine', colour: '#6fd46a' }, { name: 'Master', colour: '#58b4ff' }, { name: 'Dragon', colour: '#ffb03b' },
];
interface Base { slot: Slot; name: string; what: string }
const STANDARD = {
  'rail-jian': { slot: 'blade', name: 'Rail jian', what: 'Ground down from a length of track.' },
  'carp-jian': { slot: 'blade', name: 'Carp jian', what: 'Scales all down the blade. Taken off the Golden Carp.' },
  'tram-bow': { slot: 'bow', name: 'Tram-wire bow', what: 'Strung with wire from the old line.' },
  'visor-bow': { slot: 'bow', name: 'Company bow', what: 'It has a number, and the number is filed off.' },
  'reed-hat': { slot: 'module', name: 'Reed hat', what: 'You see more under a good brim.' },
  'opera-hat': { slot: 'module', name: 'Opera hat', what: 'Painted inside, where nobody looks.' },
  'post-coat': { slot: 'coat', name: 'Post coat', what: 'Wool, with nine pockets.' },
  'plate-coat': { slot: 'coat', name: 'Plated coat', what: 'Roof tin, sewn in where it counts.' },
  'step-boots': { slot: 'boots', name: 'Step boots', what: 'Soled for eighteen flights a day.' },
  'roof-boots': { slot: 'boots', name: 'Roof boots', what: 'They hold on wet tile.' },
} as const satisfies Record<string, Base>;
type Picture = keyof typeof STANDARD | 'parts' | 'umbrella';
interface Look { colour: string; accent: string }
interface ChapterBase extends Base { picture: Picture; look: Look }
const CHAPTER_BASES = {
  'wrist-spring': { slot: 'module', name: 'Wrist spring', what: 'A copper spring steadies the wrist through a cut.', picture: 'parts', look: { colour: '#af7955', accent: '#e2ae63' } },
  'braided-grip': { slot: 'blade', name: 'Braided grip', what: 'Red Thread’s cord woven around the jian handle.', picture: 'carp-jian', look: { colour: '#a52d32', accent: '#f17a68' } },
  'conductor-coat': { slot: 'coat', name: 'Conductor coat', what: 'Night Porter’s station coat with deep brass piped seams.', picture: 'post-coat', look: { colour: '#244768', accent: '#f2bd66' } },
  'arc-bolt-mod': { slot: 'bow', name: 'Arc-bolt mod', what: 'A blue coil recovered from Glass Eel for the crossbow rail.', picture: 'visor-bow', look: { colour: '#193c72', accent: '#53ccff' } },
  'light-boots': { slot: 'boots', name: 'Light boots', what: 'Bell Runner’s boots have thin soles and bright ankle ties.', picture: 'step-boots', look: { colour: '#653a20', accent: '#f2bf60' } },
  'sister-lens': { slot: 'module', name: 'Pale lens', what: 'Pale Sister’s lens catches light from the side.', picture: 'parts', look: { colour: '#b6b5ba', accent: '#efcaff' } },
  'heat-guard': { slot: 'coat', name: 'Heat guard', what: 'Ceramic scales and copper wire worn by Blue Rupture.', picture: 'plate-coat', look: { colour: '#5b3428', accent: '#ff9650' } },
  'insulated-wrap': { slot: 'module', name: 'Insulated wrap', what: 'Cloth and copper braid from the restored Switch House.', picture: 'parts', look: { colour: '#395954', accent: '#70dbc2' } },
  'sonar-module': { slot: 'module', name: 'Sonar module', what: 'The Flood Archive’s receiver, dried out and polished.', picture: 'parts', look: { colour: '#203b57', accent: '#59dde5' } },
  'carrying-strap': { slot: 'module', name: 'Carrying strap', what: 'Worn smooth by other people’s bags.', picture: 'parts', look: { colour: '#6b4a2c', accent: '#d8a860' } },
  // (what a side story pays, by the name its file gives it: story/quests, `pays`)
  'steel-shoulder-plate': { slot: 'coat', name: 'Steel shoulder plate', what: 'A curved plate of door steel on two straps.', picture: 'plate-coat', look: { colour: '#5f666c', accent: '#c9d2d6' } },
  'soft-shoes': { slot: 'boots', name: 'Soft shoes', what: 'Cloth soles. Somebody climbed a net in them, and nobody heard.', picture: 'step-boots', look: { colour: '#24262b', accent: '#8f8a7c' } },
  'oiled-umbrella': { slot: 'module', name: 'Oiled umbrella', what: 'Oiled paper on bamboo, mended by somebody who works by touch.', picture: 'umbrella', look: { colour: '#7a5a2e', accent: '#d9b25e' } },
  'nine-pocket-coat': { slot: 'coat', name: 'Nine-pocket coat', what: 'A postman’s wool coat, with a pocket for every street he had.', picture: 'post-coat', look: { colour: '#3d5a4a', accent: '#c9a24b' } },
  'slow-watch': { slot: 'module', name: 'Slow watch', what: 'It loses four minutes a day, and nobody has ever minded.', picture: 'parts', look: { colour: '#6d6a5e', accent: '#d8c27a' } },
  'army-coat': { slot: 'coat', name: 'Army coat', what: 'Somebody’s husband wore it home. The moths have been kept out.', picture: 'post-coat', look: { colour: '#5a5f3c', accent: '#b59a5a' } },
  'crossbow-string': { slot: 'bow', name: 'Crossbow string', what: 'New hemp, waxed twice. It wants to go.', picture: 'tram-bow', look: { colour: '#8a6a3a', accent: '#f0d9a0' } },
  'cheuks-jacket-coat': { slot: 'coat', name: 'Cheuk’s jacket', what: 'A guard’s jacket with the badge taken off.', picture: 'post-coat', look: { colour: '#2f3e55', accent: '#8fa3b8' } },
  'grooms-coat': { slot: 'coat', name: 'Groom’s armoured coat', what: 'Red outside, for the day. Steel inside, for his work.', picture: 'plate-coat', look: { colour: '#8f2323', accent: '#f0c060' } },
  'chors-sword': { slot: 'blade', name: 'Chor’s sword', what: 'He paid eight for it.', picture: 'rail-jian', look: { colour: '#7b7468', accent: '#a8a090' } },
  'sealed-lamp': { slot: 'module', name: 'Sealed lamp', what: 'No rain gets in and no light is wasted.', picture: 'parts', look: { colour: '#4a5a50', accent: '#ffd27a' } },
  'riggers-gloves': { slot: 'module', name: 'Rigger’s gloves', what: 'Palms of old belt leather, sewn double.', picture: 'parts', look: { colour: '#7a5230', accent: '#d9a45a' } },
  'grey-hood': { slot: 'module', name: 'Grey hood', what: 'Everybody on that tour wore one.', picture: 'reed-hat', look: { colour: '#777a7c', accent: '#c4c7c8' } },
  'signalmans-coat': { slot: 'coat', name: 'Signalman’s coat', what: 'Quilted thick, for a man who has to jump off things.', picture: 'post-coat', look: { colour: '#2c4a58', accent: '#e8a03c' } },
  // (what a chain of contracts ends with)
  'parachute-silk': { slot: 'module', name: 'Parachute silk', what: 'Eight gores of it, patched. It has robbed a good many balconies.', picture: 'umbrella', look: { colour: '#eee3c8', accent: '#b23422' } },
  'rope-soles': { slot: 'boots', name: 'Rope soles', what: 'Plaited hemp. They hold where a house hangs by the same stuff.', picture: 'step-boots', look: { colour: '#8d744c', accent: '#d9c08a' } },
  'wound-cuff': { slot: 'module', name: 'Wound cuff', what: 'What was left of the cable, wound as tight as the motor.', picture: 'parts', look: { colour: '#8a4f2c', accent: '#e59a5c' } },
  'pipe-jian': { slot: 'blade', name: 'Pipe jian', what: 'Drawn out of a kitchen pipe that went home the long way.', picture: 'rail-jian', look: { colour: '#8a5a3c', accent: '#e0a06a' } },
} as const satisfies Record<string, ChapterBase>;

export const BASES = { ...STANDARD, ...CHAPTER_BASES };
export type BaseId = keyof typeof BASES;
export const BASE_IDS = Object.keys(BASES) as BaseId[];
const STANDARD_IDS = Object.keys(STANDARD) as (keyof typeof STANDARD)[];
export const UNIQUE_REWARDS = {
  'red-thread': { base: 'braided-grip', grade: 2, level: 2 },
  'night-porter': { base: 'conductor-coat', grade: 2, level: 2 },
  'glass-eel': { base: 'arc-bolt-mod', grade: 2, level: 3 },
  'bell-runner': { base: 'light-boots', grade: 2, level: 4 },
  'pale-sister': { base: 'sister-lens', grade: 2, level: 5 },
  'blue-rupture': { base: 'heat-guard', grade: 3, level: 6 },
  'switch-house': { base: 'insulated-wrap', grade: 1, level: 2 },
  'flood-archive': { base: 'sonar-module', grade: 3, level: 5 },
  'next-week': { base: 'carrying-strap', grade: 2, level: 2 },
  'steel-shoulder-plate': { base: 'steel-shoulder-plate', grade: 2, level: 3 },
  'soft-shoes': { base: 'soft-shoes', grade: 2, level: 5 },
  'oiled-umbrella': { base: 'oiled-umbrella', grade: 2, level: 4 },
  'nine-pocket-coat': { base: 'nine-pocket-coat', grade: 2, level: 8 },
  'slow-watch': { base: 'slow-watch', grade: 2, level: 3 },
  'army-coat': { base: 'army-coat', grade: 2, level: 6 },
  'crossbow-string': { base: 'crossbow-string', grade: 2, level: 7 },
  'cheuks-jacket-coat': { base: 'cheuks-jacket-coat', grade: 2, level: 7 },
  'grooms-coat': { base: 'grooms-coat', grade: 2, level: 9 },
  'chors-sword': { base: 'chors-sword', grade: 1, level: 10 },
  'sealed-lamp': { base: 'sealed-lamp', grade: 2, level: 12 },
  'riggers-gloves': { base: 'riggers-gloves', grade: 2, level: 14 },
  'grey-hood': { base: 'grey-hood', grade: 2, level: 14 },
  'signalmans-coat': { base: 'signalmans-coat', grade: 2, level: 16 },
  'parachute-silk': { base: 'parachute-silk', grade: 2, level: 17 },
  'rope-soles': { base: 'rope-soles', grade: 3, level: 15 },
  'wound-cuff': { base: 'wound-cuff', grade: 3, level: 15 },
  'pipe-jian': { base: 'pipe-jian', grade: 3, level: 12 },
} as const satisfies Record<string, { base: BaseId; grade: Grade; level: number }>;
export type RewardId = keyof typeof UNIQUE_REWARDS;
const REWARD_IDS = Object.keys(UNIQUE_REWARDS) as RewardId[];
const rewardOf = (i: Item): RewardId | undefined => REWARD_IDS.find((id) => UNIQUE_REWARDS[id].base === i.base);
/** A thing with a name of its own, once in a hero's life. Null: he has had it, or nothing is called that, or it is for a slot he can't use yet (`without`) */
export function reward(gear: Gear, name: string, without: readonly Slot[] = []): Item | null { const id = REWARD_IDS.find((x) => x === name); if (!id || gear.rewards.includes(id) || without.includes(BASES[UNIQUE_REWARDS[id].base].slot)) return null; gear.rewards.push(id); return { id: gear.next++, ...UNIQUE_REWARDS[id] }; }
export const canDiscard = (i: Item): boolean => !rewardOf(i);

export const PERKS = {
  'red-thread': { counter: 1.25, text: 'Parry counters do 25% more damage.' },
  'night-porter': { shove: .65, text: 'Attacks shove you 35% less.' },
  'glass-eel': { jumps: 1, text: 'A charged crossbow bolt arcs to one extra foe on wet ground.' },
  'bell-runner': { dodge: 5, text: 'Dodges cost 5 less stamina.' },
  'pale-sister': { sight: 8, text: 'Keep foes in sight through smoke within 8 metres.' },
  'blue-rupture': { damage: .7, shove: .45, text: 'Take 30% less heat damage and 55% less sideways shove from Hawk’s vents.' },
  'switch-house': { damage: .7, text: 'Take 30% less electrical damage.' },
  'flood-archive': { recovery: .65, text: 'Your hook is ready for another foe 35% sooner.' },
  'slow-watch': { slip: 1.6, text: 'Time drags 60% longer after a perfect dodge.' },
  'crossbow-string': { charge: 1.25, text: 'A charged bolt is ready 20% sooner.' },
  'sealed-lamp': { shows: true, text: 'Hidden things of a district stand on your map.' },
  'riggers-gloves': { climb: 1.25, text: 'You climb 25% faster.' },
  'signalmans-coat': { falls: .7, text: 'Falls take 30% less.' },
} as const satisfies Partial<Record<RewardId, { text: string } & Record<string, string | number | boolean>>>;

export function perkOf(i: Item): string {
  const id = rewardOf(i), all: Partial<Record<RewardId, { text: string }>> = PERKS;
  return (id && all[id]?.text) ?? '';
}

export const slotOf = (i: Item): Slot => BASES[i.base].slot;
export function pictureOf(i: Item): Picture {
  const base = BASES[i.base];
  return 'picture' in base ? base.picture : i.base as keyof typeof STANDARD;
}
export function lookOf(i: Item): Look {
  const base = BASES[i.base];
  return 'look' in base ? base.look : { colour: GRADES[i.grade].colour, accent: GRADES[i.grade].colour };
}
export const titleOf = (i: Item): string => `${GRADES[i.grade].name} ${BASES[i.base].name.charAt(0).toLowerCase()}${BASES[i.base].name.slice(1)}`;

/** What the fight hears of it. `blade` and `bow`: weapon tiers over what the level gives (balance.ts, tierMul) */
/** Just one set of fittings can be fastened to his harness. */
export type Fit = 'guard' | 'runner' | 'arc';
export interface Worn { blade: number; bow: number; /** more hard hits, 0 to 1 */ luck: number; health: number; /** breath back for each blow that lands */ breath: number; perks?: readonly RewardId[]; fit?: Fit }
export const BARE: Readonly<Worn> = { blade: 0, bow: 0, luck: 0, health: 0, breath: 0 };
/** a blade is worth this many tiers by its grade, and loses some for each level the hero has over it */
const TIER = [0.12, 0.32, 0.55, 0.85] as const, BEHIND = 0.12;
const HEALTH = [0.04, 0.08, 0.13, 0.19] as const, LUCK = [0.01, 0.025, 0.045, 0.07] as const, BREATH = [1, 2, 3, 4.5] as const;

/** what one thing is worth to a hero of this level, in its slot's own measure */
export function worth(i: Item, hero: number): number {
  switch (slotOf(i)) {
    case 'blade': case 'bow': return Math.max(0, TIER[i.grade] - BEHIND * Math.max(0, hero - i.level));
    case 'coat': return Math.round(heroHp(i.level) * HEALTH[i.grade]);
    case 'module': return LUCK[i.grade] + 0.004 * (i.level - 1);
    case 'boots': return BREATH[i.grade] + 0.3 * (i.level - 1);
  }
}
export function wornOf(gear: Gear, hero: number, fit?: Fit): Worn {
  const of = (s: Slot): number => { const i = gear.worn[s]; return i ? worth(i, hero) : 0; };
  const perks = SLOTS.flatMap((s) => { const i = gear.worn[s]; return i ? rewardOf(i) ?? [] : []; });
  const health = of('coat');
  return { blade: of('blade'), bow: of('bow'), luck: of('module'), health: fit === 'runner' ? Math.floor(health * .5) : health, breath: of('boots'), ...(perks.length ? { perks } : {}), ...(fit && { fit }) };
}
/** above 0: better than what is worn there */
export function better(i: Item, gear: Gear, hero: number): number { const now = gear.worn[slotOf(i)], d = worth(i, hero) - (now ? worth(now, hero) : 0); return Math.abs(d) < 1e-6 ? 0 : d; }

/** what a counter gives for it */
export const price = (i: Item): number => Math.round([4, 10, 26, 70][i.grade] * (1 + 0.25 * (i.level - 1)));
/** ... and asks. A master piece is saved for: about six minutes of fighting at its wearer's level, where a fine one takes under one */
export const asks = (i: Item): number => i.asking ?? price(i) * (i.grade < 2 ? 4 : 14);
export const PART = 3;
/** the smith brings a thing up to the hero's level */
export const rework = (i: Item, hero: number): { parts: number; coins: number } | null => (i.level >= hero ? null : { parts: 3 + 2 * i.grade, coins: 8 * (hero - i.level) * (i.grade + 1) });

/** puts it on; what was there goes into the bag. False: it is not in the bag */
export function wear(gear: Gear, id: number): boolean {
  const n = gear.bag.findIndex((i) => i.id === id);
  if (n < 0) return false;
  const [i] = gear.bag.splice(n, 1), s = slotOf(i), was = gear.worn[s];
  gear.worn[s] = i;
  if (was) gear.bag.splice(n, 0, was);
  return true;
}
/** True when it went straight into the bag. */
export function stow(gear: Gear, i: Item): boolean {
  if (gear.bag.length < ROOM) { gear.bag.unshift(i); return true; }
  if (canDiscard(i)) gear.parts += 1 + i.grade;
  else gear.claimBox.push(i);
  return false;
}

/** Moves a waiting item without consuming it when the bag is still full. */
export function claim(gear: Gear, id: number): boolean {
  if (gear.bag.length >= ROOM) return false;
  const n = gear.claimBox.findIndex((i) => i.id === id);
  if (n < 0) return false;
  gear.bag.unshift(...gear.claimBox.splice(n, 1));
  return true;
}

export const salvageYield = (i: Item): number => 1 + i.grade;
export function salvage(gear: Gear, id: number): Item | null {
  const n = gear.bag.findIndex((i) => i.id === id && canDiscard(i));
  if (n < 0) return null;
  const [i] = gear.bag.splice(n, 1);
  gear.parts += salvageYield(i);
  return i;
}

export type Rank = 'common' | 'elite' | 'rare' | 'boss';
/** how likely a thing is, how its grades fall, and how much scrap */
const FALLS: Record<Rank, { chance: number; grades: readonly number[]; parts: readonly [chance: number, most: number] }> = {
  common: { chance: 0.07, grades: [58, 34, 8, 0], parts: [0.4, 1] },
  elite: { chance: 0.6, grades: [15, 50, 30, 5], parts: [1, 3] },
  rare: { chance: 1, grades: [0, 45, 42, 13], parts: [1, 4] },
  boss: { chance: 1, grades: [0, 20, 55, 25], parts: [1, 6] },
};
/** each foe without anything makes the next a little likelier: nobody fights for ten minutes and finds nothing */
const PITY = 0.035;
const CHAPTER_DROP_IDS: BaseId[] = [...STANDARD_IDS.filter((id) => BASES[id].slot !== 'module'), 'wrist-spring'];
export function roll(rng: Rng, gear: Gear, level: number, grades: readonly number[] = FALLS.common.grades, slot?: Slot, chapter = false): Item {
  let r = rng.next() * grades.reduce((a, b) => a + b, 0), grade = 0;
  while (grade < 3 && (r -= grades[grade]) >= 0) grade++;
  const of = (chapter ? CHAPTER_DROP_IDS : STANDARD_IDS).filter((b) => !slot || BASES[b].slot === slot);
  return { id: gear.next++, base: of[rng.int(0, of.length - 1)], grade: grade as Grade, level };
}
/** What a fallen foe leaves. `without`: slots of which nothing falls; `sure`: a thing falls, whatever the dice say */
export function drop(rng: Rng, gear: Gear, foe: { level: number; rank: Rank }, hero: number, chapter = false, without: readonly Slot[] = [], sure = false): { item: Item | null; parts: number } {
  const f = FALLS[foe.rank], [often, most] = f.parts, parts = rng.next() < often ? rng.int(1, most) : 0;
  if (rng.next() >= f.chance + PITY * gear.dry && !sure) { gear.dry++; return { item: null, parts }; }
  gear.dry = 0;
  // (one slot in two is one that still has nothing on it)
  const free = SLOTS.filter((s) => !gear.worn[s] && !gear.bag.some((i) => slotOf(i) === s) && (s !== 'bow' || hero >= 2) && !without.includes(s)), rest = without.length ? SLOTS.filter((s) => !without.includes(s)) : [], slot = free.length && rng.next() < 0.5 ? free[rng.int(0, free.length - 1)] : rest.length ? rest[rng.int(0, rest.length - 1)] : undefined;
  return { item: roll(rng, gear, Math.max(1, Math.min(foe.level, hero + 1)), f.grades, slot, chapter), parts };
}

/** what is kept is only believed where it can be */
export function readGear(raw: unknown, now = 0): Gear {
  const record = (x: unknown): Record<string, unknown> => x && typeof x === 'object' ? x as Record<string, unknown> : {};
  const whole = (x: unknown, lo: number, hi: number): number | null => typeof x === 'number' && Number.isSafeInteger(x) && x >= lo && x <= hi ? x : null;
  const out = newGear(), o = record(raw), seen = new Set<number>(), uniques = new Set<RewardId>();
  out.next = whole(o.next, 1, 1e9) ?? 1;
  const item = (x: unknown): Item | null => {
    const i = record(x), grade = whole(i.grade, 0, 3), level = whole(i.level, 1, 20);
    if (typeof i.base !== 'string' || !Object.hasOwn(BASES, i.base) || grade === null || level === null) return null;
    const saved = whole(i.id, 1, 1e9);
    const id = saved !== null && !seen.has(saved) ? saved : out.next;
    out.next = Math.max(out.next, id + 1);
    seen.add(id);
    return { id, base: i.base as BaseId, grade: grade as Grade, level };
  };
  const keep = (i: Item): boolean => {
    const reward = rewardOf(i);
    if (!reward) return true;
    if (uniques.has(reward)) return false;
    uniques.add(reward);
    return true;
  };
  const worn = record(o.worn);
  for (const s of SLOTS) {
    const i = item(s === 'module' ? worn.module ?? worn.hat : worn[s]);
    if (i && slotOf(i) === s && keep(i)) out.worn[s] = i;
  }
  if (Array.isArray(o.bag)) for (const rawItem of o.bag) {
    const i = item(rawItem);
    if (!i || !keep(i)) continue;
    if (out.bag.length < ROOM) out.bag.push(i);
    else if (!canDiscard(i)) out.claimBox.push(i);
  }
  if (Array.isArray(o.claimBox)) for (const rawItem of o.claimBox) {
    const i = item(rawItem);
    if (i && !canDiscard(i) && keep(i)) out.claimBox.push(i);
  }
  const rewards = Array.isArray(o.rewards) ? o.rewards : [];
  out.rewards = REWARD_IDS.filter((id) => rewards.includes(id) || uniques.has(id));
  // A recorded prize cannot be sold or used up. Restore its authored piece
  // when an older inventory has the award record without the item.
  for (const id of out.rewards) if (!uniques.has(id)) stow(out, { id: out.next++, ...UNIQUE_REWARDS[id] });
  if (Array.isArray(o.purchases)) out.purchases = [...new Set(o.purchases.flatMap((x) => whole(x, -1e9, -1) ?? []))];
  for (const [key, time] of Object.entries(record(o.restock))) {
    const id = Number(key);
    if (Number.isInteger(id) && id < 0 && id >= -512 && typeof time === 'number' && Number.isFinite(time) && time > now) {
      out.restock[id] = Math.min(time, now + 300);
    }
  }
  out.parts = whole(o.parts, 0, Number.MAX_SAFE_INTEGER) ?? 0; out.dry = whole(o.dry, 0, 99) ?? 0;
  return out;
}
