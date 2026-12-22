// A talk the player taps through, as data (story/talks/<quest>/<talk>.json). One tap shows one whole line, and nothing moves on by itself.
// Every line has an id, because its voice (story voices, by `<talk>.<line>`) and its place in the log hang on it.
import type { When } from '../zone/when.ts';

/** what the player chose in this talk that is kept: { flowers: 'kept' }. The quest keeps it (zone/quests.ts) */
export type Chosen = Record<string, string>;

/** Who can hear it. ear: only Tao, by phone or drone. near: the people he is with. around: the whole street, hall or roof. city: every screen and loudspeaker */
export type Hears = 'ear' | 'near' | 'around' | 'city';
/** how anything is said, for the voices and whoever stages it */
export interface Spoken {
  /** a word or two for the actor: "flat", "close to tears" */
  tone?: string;
  /** when it is not what the whole talk has */
  hears?: Hears;
  /** what is spoken, when it is Chinese. `text` is then the English under it */
  han?: string;
  /** a staged silence after it (s): his tap clears the box, the place is seen for so long, and then it goes on. Only a skip cuts it short */
  quiet?: number;
}
export interface Line extends Spoken { id: string; /** story/people.json */ who: string; text: string; /** which portrait, when there is more than one */ face?: string; if?: When }
export interface Reply extends Spoken {
  id: string;
  /** exactly what he will say; or, with `deed`, what he will do; or, with `silent`, that he says nothing */
  text: string; deed?: true; silent?: true; then?: readonly Step[];
}
export interface Choice {
  /** what the quest keeps it as, if it is kept */
  choice: string;
  /** It changes the story: a red edge, held this many seconds, never passed by a skip, and remembered. Without it nothing is kept. */
  changes?: number;
  replies: readonly Reply[]; if?: When;
}
/** One button in the middle of a talk: a thing he does, not a choice. Nothing is kept, and a skip does it for him */
export interface Press { press: string; text: string; if?: When }
/** what happens meanwhile, for whoever stages the talk. The player never reads it */
export interface Note { note: string; if?: When }
export type Step = Line | Choice | Press | Note;

/** how long each kind may be: rules.ts holds the numbers */
export type Kind = 'main' | 'turn' | 'side' | 'crew' | 'boss' | 'shop';
export interface TalkData {
  /** <quest>/<talk>, as a quest's goal names it, and as the file is found */
  id: string; kind: Kind;
  /** where in the script it comes from, for the writers */
  from?: string;
  /** for every line that does not say otherwise */
  hears?: Hears;
  steps: readonly Step[];
  /** the one line shown when it was skipped: what to do now. "" says on purpose that nothing is shown: none was written, or nothing is left to do */
  skip: string;
}

/** `portrait`: story/portraits/<it>.webp. Without one, this is a stranger. The hero stands on the right. */
export interface Person { name: string; han?: string; portrait?: string; hero?: true }
export type People = Readonly<Record<string, Person>>;

export const isLine = (s: Step): s is Line => 'who' in s;
export const isChoice = (s: Step): s is Choice => 'choice' in s;
export const isPress = (s: Step): s is Press => 'press' in s;
/** the quest a talk belongs to */
export const questOf = (id: string): string => id.split('/')[0];
