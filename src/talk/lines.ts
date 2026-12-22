// Everything that is said or written outside the talk box, as data (story/lines/<quest>.json): captions while he plays,
// shouts, screens, the words of a cutscene, one shout for each retry, street talk and signs. None of it waits for a tap,
// and nothing in it is needed to play. Its voices are named as a talk's are: <quest>/<scene>.<line>.
import type { Hears, Note, Spoken } from './data.ts';
import type { When } from '../zone/when.ts';

/**
 * moving  a caption while he plays            shout  in the air, Chinese with small English under it
 * screen  one of the city's screens           phone  out of a telephone
 * scene   in a cutscene                       retry  the one shout after a lost try
 * street  people in the street, in passing
 */
export const HOW = ['moving', 'shout', 'screen', 'phone', 'scene', 'retry', 'street'];
export type How = 'moving' | 'shout' | 'screen' | 'phone' | 'scene' | 'retry' | 'street';

export interface Outside extends Spoken {
  id: string; /** story/people.json */ who: string; how: How; text: string;
  /** What in the play brings it, by name: where he stands, what he has just done. Whoever builds the mission calls it. Without one, the lines come in order */
  cue?: string;
  if?: When;
  /** What refers to it later, by name: 'm18/knock.night', a line, a talk or a step of a quest. Whoever did not hear this one misses that. It may never be dropped, however short the time is */
  later?: readonly string[];
}
/** written in the world. `text` says what it means, or is the sign itself when it is in English */
export interface Sign { id: string; sign: true; han?: string; text: string; if?: When }
export type OutsideStep = Outside | Sign | (Note & { cue?: string });

export interface Scene {
  id: string;
  /** the scene of the mission it comes from, as the mission file calls it */
  from: string;
  /** for every line that does not say otherwise */
  hears?: Hears;
  /** the cutscene it is spoken in: story/scenes.json */
  film?: string;
  lines: readonly OutsideStep[];
}
export interface LinesData { /** the mission or side story */ quest: string; from: string; scenes: readonly Scene[] }

export const isSign = (l: OutsideStep): l is Sign => 'sign' in l;
export const isSaid = (l: OutsideStep): l is Outside => 'who' in l;
/** the lines of a scene that may never be dropped (`later`), but for those that hang on something he did: what a beat has to wait for, whatever its time limit says */
export const kept = (s: Scene): string[] => s.lines.filter(isSaid).filter((l) => l.later?.length && !l.if && !l.cue).map((l) => l.id);
