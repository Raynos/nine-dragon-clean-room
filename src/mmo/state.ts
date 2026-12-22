// What the MMO round the story tells the screen: one board a page. Whoever makes something true (levels, loot, camps, contracts: MMO PLAY)
// writes it here; whoever draws it (MMO HUD, src/mmo/hud/) reads it once a picture and listens to `on`. Nothing here is ever a stand-in:
// what nobody has written is null or empty, and then the screen does not show it.
//
// Not in here, because the screen reads it straight from the fight: health, stamina, cooldowns, the foes with their names, levels, health
// and stagger, the damage done (fight.on 'hit' and 'hurt').
import type { Vec } from '../core/hook';
import type { DeedId, PictureId } from '../ui/icons';

/** worn white, green, blue, purple (game/items.ts, Grade 0 to 3) */
export type Quality = 0 | 1 | 2 | 3;

/** a pin on the round map and the big one. Foes are not marks: the map finds them in the fight */
export interface Mark {
  id: string; kind: 'goal' | 'giver' | 'board' | 'shop' | 'camp' | 'elite' | 'rare' | 'door' | 'friend' | 'loot';
  at: Vec; name?: string; level?: number;
  /** a camp that is empty now: s until they are back */ back?: number;
  /** shown on the round map's rim when it is further away than the map reaches */ rim?: boolean;
}
/** Something he has on him for a while */
export interface Buff { id: string; name: string; deed: DeedId; /** s that are left, of how many; null: until something ends it */ left: number | null; of: number | null; /** it harms him */ bad?: boolean }
/** One thing in the quest tracker beside the main goal */
export interface Task { id: string; kind: 'side' | 'contract' | 'camp' | 'event'; name: string; lines: { text: string; have?: number; of?: number; done?: boolean }[]; /** where it is: the tracker says how far */ at?: Vec | null; /** what it pays */ pays?: { xp?: number; coins?: number } }
/** One slot of the action bar beside what his hands can do: a thing to eat or to throw */
export interface Item { id: string; name: string; picture: PictureId; count: number; /** 0 ready, 1 just used */ wait?: number; key?: string }

/** One thing he found, as the bag shows it */
export interface Thing {
  id: number; name: string; quality: Quality; picture: PictureId; slot: 'blade' | 'bow' | 'coat' | 'boots' | 'module'; level: number;
  /** what it is worth: '+4 health' */ does: string; /** where it was got, or what it is made of */ about: string;
  /** in the bag: against what he wears there, 1 better, 0 the same, -1 worse, and in words: '3% more damage' */ better?: -1 | 0 | 1; than?: string;
}

/** something has just happened, once */
export type Note =
  | { type: 'xp'; amount: number; /** 'Docker', 'Contract: Clear the lane' */ from?: string; /** where it came from, for a number that flies up there */ at?: Vec }
  | { type: 'coins'; amount: number; from?: string }
  | { type: 'loot'; name: string; count?: number; quality: Quality; picture?: PictureId }
  | { type: 'level'; level: number; /** what he can do now that he could not before: 'Rising Cut' */ gives: readonly string[] }
  | { type: 'zone'; name: string; under?: string; /** the levels of its foes */ levels?: readonly [number, number] }
  | { type: 'task'; name: string; what: 'new' | 'done' | 'failed' }
  | { type: 'say'; text: string };

export class Mmo {
  /** who he is by now: written by whoever pays him, from the save (visit.earner) */
  level = 1; xp = 0; /** experience from this level to the next; 0: there is none above it */ next = 0; coins = 0;
  /** the level he fights at here: in an earlier mission lower than his own, and what he can do is that level's. Null: his own */ fights: number | null = null;
  /** where he is, under the round map: 'The gorge line' */ zone: string | null = null;
  marks: readonly Mark[] = []; tasks: readonly Task[] = []; buffs: readonly Buff[] = []; items: readonly Item[] = [];
  /** what he wears, and what is in the bag, the newest first; `room`: how many go in. Written anew only when it changes */
  worn: Readonly<Partial<Record<Thing['slot'], Thing>>> = {}; bag: readonly Thing[] = []; room = 0; /** scrap for the smith */ parts = 0;
  /** he puts that one on, out of the bag; and takes that one apart for scrap. Null: there is no bag yet. False: it is not in there, or cannot be */
  wear: ((id: number) => boolean) | null = null; salvage: ((id: number) => boolean) | null = null;
  private readonly ears: ((n: Note) => void)[] = [];
  on(f: (n: Note) => void): void { this.ears.push(f); }
  note(n: Note): void { for (const f of this.ears) f(n); }
}
