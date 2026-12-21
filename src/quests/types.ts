// What a quest is, as data. Places are names (game/where.ts), never numbers; people are ids; every word anybody
// says is a line's id. The engine (log.ts) knows the goals below and nothing about any one quest.
import type { DistrictId } from '../city/types';
import type { Where } from './places';
import type { PersonId } from './people';
import type { QuestLineId } from './lines';
import type { SideLineId } from './side-lines';
import type { LineId } from '../audio/voices/lines';

/** a quest's own line, or one a cutscene already has */
export type LineRef = QuestLineId | SideLineId | LineId | import('../chapter/dialogue').ChapterLine;
/** the things a courier can be given to carry */
export type Item = 'crowbar' | 'lantern' | 'kitten' | 'dumplings' | 'shoes';
export type SceneId = 'arrival' | 'dont-go-up-there' | 'plumb-line' | 'lift-sticks' | 'the-table' | 'seven-sleeve' | 'carriage-three' | 'the-negative' | 'shutters-down' | 'under-the-scales' | 'the-key-bowl' | 'wet-paint' | 'operating-light' | 'a-sheet-of-carbon' | 'window-seat' | 'on-the-wire' | 'last-tuesday' | 'the-wheel' | 'the-last-car';
export type Move = 'hook' | 'dodge' | 'double jump' | 'sprint' | 'glide' | 'climb' | 'drop' | 'ride';

/** one thing the Courier may answer, and what comes of it */
export interface Choice { say: LineRef; then?: readonly LineRef[]; flag?: string }
/** a line, an answer to give, or what depends on an earlier answer */
export type Beat = LineRef | { choose: readonly Choice[] } | { if: string; say: readonly LineRef[]; or?: readonly LineRef[] };

export type Goal =
  /** be there. `brisk`: in this many seconds there is something extra in it; late is never a failure */
  | { do: 'go'; at: Where; near?: number; brisk?: number; /** who is sent to that den runs there too, from here: be first and there is something extra */ race?: Where; /** the edge over it to glide down from, for who is still up there */ leap?: Where; /** the rising air under it, for who is still down there */ up?: Where }
  | { do: 'talk'; to: PersonId; say: readonly Beat[] }
  /** look at what they sell (game/shop.ts). Buying is up to them */
  | { do: 'shop'; to: PersonId }
  /** stand there and press, or hold for `hold` seconds */
  | { do: 'use'; at: Where; verb: string; hold?: number; read?: string }
  /** clear a den (game/dens.ts). `taunt`: said as they come */
  | { do: 'fight'; den: Where; taunt?: LineRef }
  /** bring what is in your hands */
  | { do: 'carry'; to: Where; verb: string }
  /** by that line to that station; walking there is as good */
  /** A physical activity that can be resumed in the world until its outcome is recorded. */
  | { do: 'activity'; id: 'last-passenger' | 'food-deck' | 'kite' | 'voices-below' | 'empty-shoes' | 'borrowed-heat' | 'gauge-copy' | 'escape'; until: string }
  | { do: 'carriage'; at: 'board' | 'fight' | 'cab' }
  | { do: 'ride'; line: 'monorail' | 'throat-lift'; to: string }
  /** throw the hook, anywhere, and land */
  | { do: 'hook' }
  /** be as high as that place, somewhere over it or near it */
  | { do: 'height'; as: Where }
  /** stay there a while. Nothing else */
  | { do: 'look'; at: Where; secs: number }
  /** a cutscene: raised when the hero comes to `at`, waited for. `say`: its lines, for as long as nobody plays it */
  | { do: 'scene'; id: SceneId; at?: Where; say: readonly LineRef[] };

export interface Step {
  /** what the player is told, in a few words */
  text: string;
  /** and from here on, when what they were sent to find is behind them: within `m` of that place */
  close?: { at: Where; m: number; text: string };
  goal: Goal;
  /** called out once by whoever waits there, as the hero comes this near (m): heard before they are seen */
  call?: { say: LineRef; m: number };
  /** said as the step begins, without stopping anybody */
  start?: readonly LineRef[];
  /** and as it ends */
  end?: readonly LineRef[];
  /** put into the hero's hands when it ends, or taken out of them */
  gives?: Item; takes?: Item;
  /** who goes where as it begins; they stay there after */
  cast?: Partial<Record<PersonId, Where>>;
  /** won as it ends, over what the quest itself gives */
  xp?: number; coins?: number;
  /** put up for good when it ends: a lantern, a changed greeting */
  flag?: string;
}
export interface Quest {
  id: string; name: string; main?: boolean;
  /** while it is on nothing else begins: no errand comes between the player and the end of the story */
  alone?: boolean;
  district: DistrictId; level: number;
  /** quests that come first, by id */
  after?: readonly string[];
  /** the way of moving it teaches or stretches */
  teaches?: Move;
  steps: readonly Step[];
  xp: number; coins: number;
}
