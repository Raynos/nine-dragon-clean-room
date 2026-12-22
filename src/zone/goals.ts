// The kinds of goal, found by folder: a new kind is a new file in goals/, and nothing here changes.
import type { Goal } from './quest';

/** what the world says, asked once a tick. A place is a name */
export interface Facts {
  /** seconds since the last tick */
  dt: number;
  level: number;
  /** on his feet, and nobody is after him */
  calm: boolean;
  /** within r metres over the ground and dy up or down */
  near(place: string, r: number, dy?: number): boolean;
  /** those foes are beaten, for this hero */
  beaten(foes: string): boolean;
  /** standing on that moving thing, or at that stop */
  aboard(ride: string): boolean;
}
export interface GoalKind {
  do: string;
  /** what the data must say: a name of each, and what it is */
  needs: Record<string, 'name' | 'number' | 'options'>;
  /** true once the world alone shows it is done. Without it, the game says so: quests.did() */
  holds?(g: Goal, f: Facts, memo: { t: number }): boolean;
}
export type GoalKinds = ReadonlyMap<string, GoalKind>;

const files = import.meta.glob<GoalKind>('./goals/*.ts', { eager: true, import: 'default' });
export const GOALS: GoalKinds = new Map(Object.values(files).map((k) => [k.do, k]));
