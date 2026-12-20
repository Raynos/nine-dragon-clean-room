// What a game is, for its save: the progress, the quests, where they stood, how long they have played.
import { CHAPTER, MAIN as CHAPTER_MAIN } from '../chapter/campaign';
import type { TrolleySave } from '../chapter/trolley';
import type { StepsFireSave } from '../chapter/steps-fire';
import type { FishPumpSave } from '../chapter/fish-pump';
import type { EscapeSave } from '../chapter/escape';
import type { DefenseSave } from '../chapter/defense';
import type { HeatSave, SurgeSave } from '../chapter/heat';
import type { BatterySave } from '../chapter/battery';
import type { ArchiveSave } from '../chapter/archive';
import type { KiteSave } from '../chapter/kite';
import type { StationSave } from '../chapter/station';
import type { BestiarySave } from '../chapter/bestiary';
import type { ChallengeTimes } from '../chapter/challenges';
import type { HuntSave } from '../chapter/hunts';
import type { BlackoutSave } from '../chapter/blackout';
import type { ContractSave } from '../chapter/contracts';
import type { SwitchRun } from '../chapter/switch';
import type { WeaponSave } from '../combat/loadout';
import type { Vec } from '../core/hook';
import { noQuests, type QuestSave } from '../quests/log';
import { MAIN } from '../quests/main';
import type { Goal } from '../quests/types';
import { newGear, type Gear } from './items';
import { newProgress, type ProgressSave } from './progress';
import { SIDES } from '../quests/sides';
import type { Quest } from '../quests/types';
import { handCity, pointOf } from './where';

/** the covered road, at its outer end */
export const START = 'dragon-gate-square:way-in';
export interface GameSave {
  progress: ProgressSave;
  gear: Gear;
  weapons?: WeaponSave;
  quests: QuestSave;
  /** the last calm ground, and the street or place it belongs to: the plan may have moved under the numbers */
  spot: { at: Vec; on: string };
  /** lift stations that are open */
  lifts: string[];
  switch?: SwitchRun;
  contracts?: ContractSave;
  blackout?: BlackoutSave;
  hunts?: HuntSave;
  bestiary?: BestiarySave;
  challengeTimes?: ChallengeTimes;
  station?: StationSave;
  fishPump?: FishPumpSave;
  escape?: EscapeSave;
  defense?: DefenseSave;
  heat?: HeatSave;
  surge?: SurgeSave;
  battery?: BatterySave;
  archive?: ArchiveSave;
  kite?: KiteSave;
  trolley?: TrolleySave;
  stepsFire?: StepsFireSave;
  laundryBest?: number;
  seconds: number;
}
export const freshSave = (): GameSave => ({ progress: newProgress(), gear: newGear(), quests: noQuests(), spot: { at: pointOf(START), on: START }, lifts: [], seconds: 0 });

/** where a goal is, if it is a place and not a person */
const goalAt = (g: Goal): string | null => (g.do === 'go' || g.do === 'use' || g.do === 'look' ? g.at : g.do === 'carry' || g.do === 'ride' ? g.to : g.do === 'height' ? g.as : g.do === 'fight' ? g.den : g.do === 'scene' ? g.at ?? null : null);
const stands = (q: Quest): boolean => handCity()?.places.some((p) => p.id === q.district) ?? true;
/** the quests there is ground for. The main line ends at the first District that is not built, though a later quest comes back to one that is */
export function built(): Quest[] {
  if (handCity()?.stack) return CHAPTER;
  const gap = MAIN.findIndex((q) => !stands(q));
  return [...(gap < 0 ? MAIN : MAIN.slice(0, gap)), ...SIDES.filter(stands)];
}
/** A TEST start: as if every main quest before this one were done, standing where the last of them ended. Null: no such quest. For one that is not built yet: after the last that is. */
export function testSave(id: string): GameSave | null {
  const main = handCity()?.stack ? CHAPTER_MAIN : MAIN;
  const at = main.findIndex((q) => q.id === id), n = Math.min(at, built().filter((q) => q.main).length), s = freshSave();
  if (at < 0) return null;
  for (const q of main.slice(0, n)) {
    s.quests.done.push(q.id);
    for (const st of q.steps) if (st.flag) s.quests.flags.push(st.flag);
  }
  const last = main.slice(0, n).flatMap((q) => q.steps.map((st) => goalAt(st.goal))).filter((p) => p !== null).pop();
  if (last) s.spot = { at: pointOf(last), on: last };
  s.progress.level = Math.max(1, Math.min(6, n === 0 ? 1 : n));
  return s;
}
