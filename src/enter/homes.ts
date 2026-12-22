// The homes one can walk into, as data (story/homes.json), and which of the four answers he gets there. No DOM, no renderer.
//
//   out    they send him out        tea    they offer him something
//   hide   they hide, or run        fight  they stand up
import data from '../../story/homes.json';
import { hash2 } from '../core/rng';
import type { Pose } from '../crowd/poses';
import type { Thing } from '../crowd/things';
import { DAY } from '../zone/clock';
import type { Memory } from '../zone/parts/neighbours';
import { DOINGS } from '../residents/doings';
import type { Hour } from '../residents/day';
import type { Person } from '../residents/residents';

export type Answer = 'out' | 'tea' | 'hide' | 'fight';
export type Flat = readonly [x: number, z: number];
/** Somewhere in the room. `by`: the last place one walks to on the way there, where furniture is in the way */
export interface Spot { at: Flat; face: number; by?: Flat; seat?: number; /** over the floor (m) */ high?: number; lie?: boolean; doze?: boolean; pose?: Pose; holds?: readonly Thing[] }
export interface Owner {
  id: string; name: string; voice: string; seed: number; pace: number; kind?: 'child'; day: readonly Hour[];
  work: Spot; sleep?: Spot; hide?: Spot;
  /** blind: hears within so many metres what others see */ hears?: number;
}
export interface Owned { id: string; name: string; /** what it is to look at */ look: string; /** the room's own piece, by its mark (look/things/room.ts: takes): the room leaves it out, and it is drawn by itself */ mark?: string; at: readonly [x: number, y: number, z: number]; worth: number; /** it is money: it goes into his purse */ coins?: boolean }
export interface Say { on: string; who: string; text: string; /** it is spoken, and needs a voice */ voice?: boolean; /** what somebody does: nobody says it */ deed?: boolean }
export interface Home {
  name: string; temper: Answer;
  /** the way through the room, from its door in */ way: readonly Flat[];
  /** where he may sit */ seat?: { at: Flat; face: number; high: number; by?: Flat };
  people: readonly Owner[]; owned: readonly Owned[]; says: readonly Say[]; /** what the first, the second … of them fights with (foes/kinds) */ foes?: readonly string[];
}
export const HOMES = data.homes as unknown as Readonly<Record<string, Home>>;
export const GUARDS = data.guards as readonly { who: string; text: string }[];
/** the numbers all homes have in common, [value, what it is] in the data */
export const G = Object.fromEntries(Object.entries(data.guesses.all).map(([k, v]) => [k, (v as [number, string])[0]])) as { readonly [K in keyof typeof data.guesses.all]: number };

/** of ten homes, 4 send him out, 3 offer something, 2 hide and 1 fights: for all those that nobody has written by hand */
export const temperOf = (seed: number): Answer => { const t = hash2(seed, 1301) * 10; return t < 4 ? 'out' : t < 7 ? 'tea' : t < 9 ? 'hide' : 'fight'; };

export interface Known { /** he knocked first */ knocked?: boolean; /** they slept */ asleep?: boolean; /** he was in there when they came back */ caught?: boolean; now: number }
/** thefts they know were his, and that are not settled */
export const owed = (m: Memory): number => m.taken.filter((t) => t.seen).reduce((n, t) => n + t.worth, 0);
export const wary = (m: Memory, now: number): boolean => m.thefts >= G.never || (m.settled !== null && now - m.settled < G.wary * DAY);
/** what they answer, by what they are like, how he came in, and what they remember */
export function answerOf(temper: Answer, m: Memory, k: Known): Answer {
  if (temper === 'fight') return 'fight';
  if (owed(m) || wary(m, k.now) || k.asleep) return temper === 'hide' && !k.asleep ? 'hide' : 'out';
  if (k.caught) return temper === 'tea' ? 'out' : temper;
  return temper === 'out' && k.knocked ? 'tea' : temper;
}

/** as people of the city's clock (residents/) */
export const peopleOf = (h: Home): Person[] => h.people.map((p) => ({ id: p.id, seed: p.seed, pace: p.pace, late: 0, voice: p.voice as Person['voice'], kind: p.kind, day: p.day }));

/** what every home has to have words for, by what its people are like */
const WORDS: Record<Answer, readonly string[]> = {
  out: ['enter', 'knock', 'tea', 'drunk', 'warn', 'guards', 'left', 'woken', 'wary'], tea: ['enter', 'knock', 'tea', 'drunk', 'warn', 'guards', 'left', 'woken', 'wary'],
  hide: ['enter', 'cornered', 'knock', 'found', 'secret', 'warn', 'guards', 'left', 'woken', 'wary'], fight: ['enter', 'knock', 'rise', 'beaten'],
}, ALL = ['back', 'theft', 'gave', 'paid', 'thief', 'missed', 'honest'];
/** What is wrong with a home's data, in plain words. `foes`: the kinds there are */
export function faults(id: string, h: Home, foes?: readonly string[]): string[] {
  const out: string[] = [], say = (s: string): void => { out.push(`${id}: ${s}`); }, ids = new Set(h.people.map((p) => p.id)), on = new Set(h.says.map((s) => s.on));
  if (h.way.length < 2) say('no way leads into it');
  for (const w of [...WORDS[h.temper], ...ALL]) if (!on.has(w)) say(`nobody has a word for "${w}"`);
  for (const w of on) if (![...WORDS[h.temper], ...ALL].includes(w)) say(`"${w}" never comes up`);
  for (const s of h.says) {
    if (!ids.has(s.who)) say(`"${s.who}" does not live here`);
    if (!!s.voice === !!s.deed) say(`"${s.text}" is either spoken or done`);
    if (s.text.split(' ').length > 20) say(`"${s.text}" is too long to read in passing`);
  }
  for (const p of h.people) {
    for (const d of p.day) if (!DOINGS[d.do]) say(`${p.id} cannot do "${d.do}"`);
    if (p.day.some((d) => d.at === id && d.do === 'sleeps') !== !!p.sleep) say(`${p.id} needs a place to sleep, exactly if they sleep here`);
    if (h.temper === 'hide' && !p.hide) say(`${p.id} has nowhere to hide`);
  }
  if ((h.temper === 'out' || h.temper === 'tea') && !h.seat) say('there is no seat to offer him');
  if (h.temper === 'fight' && h.foes?.length !== h.people.length) say('each of them fights with something');
  for (const f of h.foes ?? []) if (foes && !foes.includes(f)) say(`nobody fights with "${f}"`);
  if (new Set(h.owned.map((o) => o.id)).size !== h.owned.length) say('two things have the same name');
  return out;
}
