// What a quest is, as data: one file in story/quests/, named by its id. Places, people, camps and things are names;
// the world knows where they are. Nothing in src/ may name a quest: a mission is added by adding its file.
import type { When } from './when';

export type { When } from './when';
/** what has to be done. `do` is a kind of goal, one file each in goals/ */
export interface Goal { do: string; [more: string]: unknown }

export interface Option { id: string; text: string }
export interface Step {
  /** kept in saves, so it never changes. The words may */
  id: string;
  /** what the player is told, in a few words */
  text: string;
  goal: Goal;
  /** left out for good unless this holds when it is reached: how a choice changes what comes next */
  only?: When;
  /** reached, but asleep until this holds: a story that runs in stages */
  waits?: When;
  /** flags put up for good when it ends */
  flags?: readonly string[];
  /** put into the hero's hands when it ends, or taken out of them */
  gives?: string; takes?: string;
}
/** what one place looks like because of this quest: the first look that holds */
export interface Look {
  when: When;
  /** things that stand there, by name */
  shows: readonly string[];
  /** changes before the hero's eyes. Without it the street changes once he has gone */
  now?: boolean;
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
  /** its last moment: undecided by now, it is late. Every side story has one, or says "never" */
  until?: When | 'never';
  steps: readonly Step[];
  street?: readonly { at: string; looks: readonly Look[] }[];
  /** the named thing it pays, over the coins and experience its kind gives (pay.ts) */
  pays?: string;
}
/** the options of a step that is a choice */
export const optionsOf = (s: Step): readonly Option[] => (s.goal.do === 'choose' ? s.goal.options as Option[] : []);
/** mission foes rise to the hero's level and never fall under the quest's own */
export const foeLevel = (q: Quest, hero: number): number => Math.max(q.level, hero);
