// What a game is, for its save: the progress, the quests, where they stood, how long they have played.
import type { Vec } from '../core/hook';
import { noQuests, type QuestSave } from '../quests/log';
import { MAIN } from '../quests/main';
import type { Goal } from '../quests/types';
import { newProgress, type ProgressSave } from './progress';
import { pointOf } from './where';

/** the covered road, at its outer end */
export const START = 'dragon-gate-square/east-road@0.06';
export interface GameSave {
  progress: ProgressSave;
  quests: QuestSave;
  /** the last calm ground, and the street or place it belongs to: the plan may have moved under the numbers */
  spot: { at: Vec; on: string };
  /** lift stations that are open */
  lifts: string[];
  seconds: number;
}
export const freshSave = (): GameSave => ({ progress: newProgress(), quests: noQuests(), spot: { at: pointOf(START), on: START }, lifts: [], seconds: 0 });

/** where a goal is, if it is a place and not a person */
const placeOf = (g: Goal): string | null => (g.do === 'go' || g.do === 'use' || g.do === 'look' ? g.at : g.do === 'carry' || g.do === 'ride' ? g.to : g.do === 'height' ? g.as : g.do === 'fight' ? g.den.replace(':', '@') : g.do === 'scene' ? g.at ?? null : null);
/** A TEST start: as if every main quest before this one were done, standing where the last of them ended. Null: no such quest. */
export function testSave(id: string): GameSave | null {
  const n = MAIN.findIndex((q) => q.id === id), s = freshSave();
  if (n < 0) return null;
  for (const q of MAIN.slice(0, n)) {
    s.quests.done.push(q.id);
    for (const st of q.steps) if (st.flag) s.quests.flags.push(st.flag);
  }
  const last = MAIN.slice(0, n).flatMap((q) => q.steps.map((st) => placeOf(st.goal))).filter((p) => p !== null).pop();
  if (last) s.spot = { at: pointOf(last), on: last };
  s.progress.level = Math.max(1, Math.min(6, n === 0 ? 1 : n));
  return s;
}
