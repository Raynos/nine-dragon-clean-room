// What a quest is, as data: one file in story/quests/, named by its id. Places, people, camps and things are names;
// the world knows where they are. Nothing in src/ may name a quest: a mission is added by adding its file.
import type { When } from './when';

export type { When } from './when';
/** what has to be done. `do` is a kind of goal, one file each in goals/ */
export interface Goal { do: string; [more: string]: unknown }

/** a number of the counter, moved when a step ends: set to `to`, or moved by `by`; `pencil`: the number written under it */
export interface Count { line: string; to?: number; by?: number; pencil?: number; when?: When }

export interface Option { id: string; text: string }
export interface Step {
  /** kept in saves, so it never changes. The words may */
  id: string;
  /** what the player is told, in a few words */
  text: string;
  /** false: the screen names no goal while it is on, and `text` is empty. For a stretch where the player has to find out himself */
  shown?: false;
  goal: Goal;
  /** left out for good unless this holds when it is reached: how a choice changes what comes next */
  only?: When;
  /** reached, but asleep until this holds: a story that runs in stages */
  waits?: When;
  /** nobody has built it yet: here the story ends for now, paid and off his list, whatever he has finished since. Taken out by whoever builds it */
  unbuilt?: true;
  /** flags put up for good when it ends */
  flags?: readonly string[];
  /** put into the hero's hands when it ends, or taken out of them */
  gives?: string; takes?: string;
  /** what the counter says once it has ended (parts/counter.ts) */
  counts?: readonly Count[];
  /** a press he will not do meanwhile, and how the game shows that it heard. For whoever plays the step */
  refuses?: { press: string; shows: string };
  /** where it was written: the mission's file, and the scene in it */
  from?: string;
}
/** something the play decides, with no step the player sees: the stair was clear. Kept like a choice, once */
export interface Mark { id: string; options: readonly string[]; /** what in the play decides it */ by: string }
/** what one place looks like because of this quest: the first look that holds */
export interface Look {
  when: When;
  /** things that stand there, by name */
  shows: readonly string[];
  /** changes before the hero's eyes. Without it the street changes once he has gone */
  now?: boolean;
}
/** what the whole story leaves in the city and on its people, over many missions (story/leaves.json) */
export interface Leaves {
  streets: readonly { at: string; looks: readonly Look[] }[];
  /** by person: each thing they wear or carry from then on. `over`: it takes the place of that one */
  people: Readonly<Record<string, readonly { wears: string; when: When; over?: string }[]>>;
  /** the lines of the counter, in order, and what is engraved beside each */
  counter: Readonly<Record<string, string>>;
}
export type QuestKind = 'main' | 'side' | 'job';
export interface Quest {
  id: string;
  kind: QuestKind;
  name: string;
  /** its foes are never below this, and rise with the hero. It locks nobody out */
  level: number;
  /** where it is found */
  place: string;
  /** a main mission: how many foes share its purse. Without it each takes a plain foe's pay while the purse lasts */
  foes?: number;
  opens?: When;
  /** Missions on whose ground a side story lies: while one of them is played there it can't be begun, and what he has begun of it rests, with nobody and nothing of it to be seen */
  yields?: readonly string[];
  /** It stands over the whole story: one goal, always shown, never the tracked one, not paid, and ticked the moment this holds */
  stands?: When;
  marks?: readonly Mark[];
  /** its last moment: undecided by now, it is late. Every side story has one, or says "never" */
  until?: When | 'never';
  steps: readonly Step[];
  street?: readonly { at: string; looks: readonly Look[] }[];
  /** the named thing it pays, over the coins and experience its kind gives (pay.ts) */
  pays?: string;
}
/** the options of a step that is a choice */
export const optionsOf = (s: Step): readonly Option[] => (s.goal.do === 'choose' ? s.goal.options as Option[] : []);
/** The level the screen shows for it: a side story is his from the level it opens by, and whoever fights in it comes at his own level. (Its `level` is what it pays by.) The Goddess said "level 5" to a player of level 1 for whom it was the first one */
export const shownLevel = (q: Quest): number => { const by = (w: When | undefined): number => (!w ? 0 : 'level' in w ? w.level : 'all' in w ? Math.max(0, ...w.all.map(by)) : 0); return (q.kind === 'side' && by(q.opens)) || q.level; };
/** mission foes rise to the hero's level and never fall under the quest's own */
export const foeLevel = (q: Quest, hero: number): number => Math.max(q.level, hero);
