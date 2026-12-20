// What the Courier can wear and carry off from a fight: five slots, four grades, and one number that counts for each slot,
// so that better or worse is seen at a glance. A thing keeps only what cannot be worked out again: what it is, its grade
// and its level. No three.js here, and no DOM: the bag draws it (game/bag.ts), the fight only hears of its Worn.
import { heroHp } from '../combat/balance';
import type { Rng } from '../core/rng';

export type Slot = 'blade' | 'bow' | 'hat' | 'coat' | 'boots';
export const SLOTS: readonly Slot[] = ['blade', 'bow', 'hat', 'coat', 'boots'];
export type Grade = 0 | 1 | 2 | 3;
export interface Item { /** tells two of a kind apart */ id: number; base: BaseId; grade: Grade; level: number }
export interface Gear { worn: Partial<Record<Slot, Item>>; bag: Item[]; /** scrap off foes: the smith works with it, anybody buys it */ parts: number; /** the next thing's number */ next: number; /** fights since something last fell */ dry: number }
export const newGear = (): Gear => ({ worn: {}, bag: [], parts: 0, next: 1, dry: 0 });
/** so much fits in the bag: what is found after that goes for parts */
export const ROOM = 20;

export const GRADES: readonly { name: string; colour: string }[] = [
  { name: 'Plain', colour: '#b3bdbe' }, { name: 'Fine', colour: '#6fd46a' }, { name: 'Master', colour: '#58b4ff' }, { name: 'Dragon', colour: '#ffb03b' },
];
interface Base { slot: Slot; name: string; what: string }
export const BASES = {
  'rail-jian': { slot: 'blade', name: 'Rail jian', what: 'Ground down from a length of track.' },
  'carp-jian': { slot: 'blade', name: 'Carp jian', what: 'Scales all down the blade. Taken off the Golden Carp.' },
  'tram-bow': { slot: 'bow', name: 'Tram-wire bow', what: 'Strung with wire from the old line.' },
  'visor-bow': { slot: 'bow', name: 'Company bow', what: 'It has a number, and the number is filed off.' },
  'reed-hat': { slot: 'hat', name: 'Reed hat', what: 'You see more under a good brim.' },
  'opera-hat': { slot: 'hat', name: 'Opera hat', what: 'Painted inside, where nobody looks.' },
  'post-coat': { slot: 'coat', name: 'Post coat', what: 'Wool, with nine pockets.' },
  'plate-coat': { slot: 'coat', name: 'Plated coat', what: 'Roof tin, sewn in where it counts.' },
  'step-boots': { slot: 'boots', name: 'Step boots', what: 'Soled for eighteen flights a day.' },
  'roof-boots': { slot: 'boots', name: 'Roof boots', what: 'They hold on wet tile.' },
} as const satisfies Record<string, Base>;
export type BaseId = keyof typeof BASES;
export const BASE_IDS = Object.keys(BASES) as BaseId[];
export const slotOf = (i: Item): Slot => BASES[i.base].slot;
export const titleOf = (i: Item): string => `${GRADES[i.grade].name} ${BASES[i.base].name.charAt(0).toLowerCase()}${BASES[i.base].name.slice(1)}`;

/** What the fight hears of it. `blade` and `bow`: weapon tiers over what the level gives (balance.ts, tierMul) */
export interface Worn { blade: number; bow: number; /** more hard hits, 0 to 1 */ luck: number; health: number; /** breath back for each blow that lands */ breath: number }
export const BARE: Readonly<Worn> = { blade: 0, bow: 0, luck: 0, health: 0, breath: 0 };
/** a blade is worth this many tiers by its grade, and loses some for each level the hero has over it */
const TIER = [0.12, 0.32, 0.55, 0.85] as const, BEHIND = 0.12;
const HEALTH = [0.04, 0.08, 0.13, 0.19] as const, LUCK = [0.01, 0.025, 0.045, 0.07] as const, BREATH = [1, 2, 3, 4.5] as const;

/** what one thing is worth to a hero of this level, in its slot's own measure */
export function worth(i: Item, hero: number): number {
  switch (slotOf(i)) {
    case 'blade': case 'bow': return Math.max(0, TIER[i.grade] - BEHIND * Math.max(0, hero - i.level));
    case 'coat': return Math.round(heroHp(i.level) * HEALTH[i.grade]);
    case 'hat': return LUCK[i.grade] + 0.004 * (i.level - 1);
    case 'boots': return BREATH[i.grade] + 0.3 * (i.level - 1);
  }
}
export function wornOf(gear: Gear, hero: number): Worn {
  const of = (s: Slot): number => { const i = gear.worn[s]; return i ? worth(i, hero) : 0; };
  return { blade: of('blade'), bow: of('bow'), luck: of('hat'), health: of('coat'), breath: of('boots') };
}
/** above 0: better than what is worn there */
export function better(i: Item, gear: Gear, hero: number): number { const now = gear.worn[slotOf(i)], d = worth(i, hero) - (now ? worth(now, hero) : 0); return Math.abs(d) < 1e-6 ? 0 : d; }

/** what a counter gives for it */
export const price = (i: Item): number => Math.round([4, 10, 26, 70][i.grade] * (1 + 0.25 * (i.level - 1)));
/** ... and asks */
export const asks = (i: Item): number => price(i) * 4;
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
/** into the bag; false: it was full, and the thing is parts now */
export function stow(gear: Gear, i: Item): boolean {
  if (gear.bag.length < ROOM) { gear.bag.unshift(i); return true; }
  gear.parts += 1 + i.grade;
  return false;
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
export function roll(rng: Rng, gear: Gear, level: number, grades: readonly number[] = FALLS.common.grades, slot?: Slot): Item {
  let r = rng.next() * grades.reduce((a, b) => a + b, 0), grade = 0;
  while (grade < 3 && (r -= grades[grade]) >= 0) grade++;
  const of = BASE_IDS.filter((b) => !slot || BASES[b].slot === slot);
  return { id: gear.next++, base: of[rng.int(0, of.length - 1)], grade: grade as Grade, level };
}
/** What a fallen foe leaves. `bow`: the hero has one by now */
export function drop(rng: Rng, gear: Gear, foe: { level: number; rank: Rank }, hero: number): { item: Item | null; parts: number } {
  const f = FALLS[foe.rank], [often, most] = f.parts, parts = rng.next() < often ? rng.int(1, most) : 0;
  if (rng.next() >= f.chance + PITY * gear.dry) { gear.dry++; return { item: null, parts }; }
  gear.dry = 0;
  // (one slot in two is one that still has nothing on it)
  const free = SLOTS.filter((s) => !gear.worn[s] && !gear.bag.some((i) => slotOf(i) === s) && (s !== 'bow' || hero >= 2)), slot = free.length && rng.next() < 0.5 ? free[rng.int(0, free.length - 1)] : undefined;
  return { item: roll(rng, gear, Math.max(1, Math.min(foe.level, hero + 1)), f.grades, slot), parts };
}

/** what is kept is only believed where it can be */
export function readGear(raw: unknown): Gear {
  const out = newGear(), o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, whole = (x: unknown, lo: number, hi: number): number | null => (typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi ? x : null);
  const item = (x: unknown): Item | null => {
    const i = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>, grade = whole(i.grade, 0, 3), level = whole(i.level, 1, 20);
    return typeof i.base === 'string' && i.base in BASES && grade !== null && level !== null ? { id: out.next++, base: i.base as BaseId, grade: grade as Grade, level } : null;
  };
  const worn = (o.worn && typeof o.worn === 'object' ? o.worn : {}) as Record<string, unknown>;
  for (const s of SLOTS) { const i = item(worn[s]); if (i && slotOf(i) === s) out.worn[s] = i; }
  if (Array.isArray(o.bag)) out.bag = o.bag.slice(0, ROOM).flatMap((x) => item(x) ?? []);
  out.parts = whole(o.parts, 0, 9999) ?? 0; out.dry = whole(o.dry, 0, 99) ?? 0;
  return out;
}
