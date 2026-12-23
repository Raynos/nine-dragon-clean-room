// Easy, normal, hard (row P18). The three differ in how foes behave, not only in numbers: how many come at him at once, how
// long they show a blow first, whether they strike from where he cannot see them, and whether they give him a moment after he
// is hurt. Normal is the fight as it is built and tuned. It can be changed at any time (Fight.ease); story, lessons and loot
// are the same on all three. Who may strike and when is in pace.ts.
import { heroHp, overLevelHits } from './balance';
import { RULES } from './data';

export type EaseId = 'easy' | 'normal' | 'hard';
export interface Ease {
  readonly id: EaseId;
  /** what a blow takes of his health, against normal */
  readonly hurts: number;
  /** how long a warning is, against as it was made */
  readonly warns: number;
  /** how long his blade is up to turn a blow aside (s) */
  readonly parry: number;
  /** The turns foes take are those of a fight at this level, for one at this level of his. Up to level 3 one comes at a time,
   *  with a long breath between; from 6 on two do, with a short one (foes/director.ts) */
  pace(level: number): number;
  /** foes he does not see: they never strike; they wait for him to turn round, and only so long; or they do not wait */
  readonly unseen: 'never' | 'waits' | 'strikes';
  /** after a blow has landed on him nobody begins another for so long (s) */
  readonly lets: number;
  /** a deadly fall: the umbrella opens or the hook flies by itself at the last moment */
  readonly saves: boolean;
}
export const EASE: Readonly<Record<EaseId, Ease>> = {
  easy: { id: 'easy', hurts: 0.6, warns: 1.25, parry: 0.3, pace: (level) => Math.min(level, 3), unseen: 'never', lets: 1.5, saves: true },
  normal: { id: 'normal', hurts: 1, warns: 1, parry: RULES.parry, pace: (level) => level, unseen: 'waits', lets: 0, saves: false },
  hard: { id: 'hard', hurts: 1.35, warns: 0.85, parry: 0.18, pace: (level) => Math.max(level, 6), unseen: 'strikes', lets: 0, saves: false },
};
/** one blow of a foe of his own level, or up to two above it, never takes more than this share of his full health, on easy, normal or hard: no two kill him from full */
export const MOST = 0.49;
/** the shortest warning there is, on any level (s) */
export const LEAST = 0.5;
/** three levels above him or more: such a one may kill him in two blows, and wears the mark that says so (foes/plain/crowd.ts) */
export const outranks = (foe: number, hero: number): boolean => overLevelHits(foe, hero) > 1;
/** The health that share is of. Whoever outranks him may take more, by as much as he does: that is what keeps a beginner out
 *  of a hard district, and it is no matter of ease. One or two levels above are ordinary play, and get no more */
export const fullFor = (maxHp: number, foe: number, hero: number): number => (outranks(foe, hero) ?Math.max(maxHp, heroHp(foe) * overLevelHits(foe, hero)) : maxHp);
/** what a blow takes, of what it was made to take */
export const eased = (e: Ease, amount: number, full: number): number => Math.max(1, Math.min(Math.round(amount * e.hurts), Math.floor(full * MOST)));
/** Above this share of his own full health no single blow of anybody's is the end of him, however far above him that one stands: so much of it is left him, and the next may kill.
 *  A blow that is meant to kill, and is announced as such, says so itself (`Attack.kills`) */
export const WHOLE = 0.6, LEAVES = 0.1;
export const spared = (amount: number, hp: number, maxHp: number): number => (hp > maxHp * WHOLE ? Math.min(amount, Math.max(1, Math.floor(hp - maxHp * LEAVES))) : amount);
/** how long it is shown first */
export const warned = (e: Ease, wind: number): number => Math.max(LEAST, wind * e.warns);
