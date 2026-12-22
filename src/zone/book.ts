// Every quest there is, found by folder. What may be wrong with one is in faults.ts.
import { GOALS, type GoalKinds } from './goals';
import type { Leaves, Quest } from './quest';
import leaves from '../../story/leaves.json';
import planned from '../../story/planned.json';

const files = import.meta.glob<Quest>('../../story/quests/*.json', { eager: true, import: 'default' });

const NOTHING: Leaves = { streets: [], people: {}, counter: {} };
export class Book {
  private readonly byId: Map<string, Quest>;
  /** `soon`: quests others may already wait for, though their file is not written. Nothing about them ever holds */
  constructor(readonly quests: readonly Quest[], readonly soon: readonly string[] = [], readonly goals: GoalKinds = GOALS, readonly leaves: Leaves = NOTHING) {
    this.byId = new Map(quests.map((q) => [q.id, q]));
  }
  get(id: string): Quest | undefined { return this.byId.get(id); }
}
const sorted = Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1));
/** the game's own */
export const story = (): Book => new Book(sorted.map(([, q]) => q), Object.keys(planned), GOALS, leaves as unknown as Leaves);
/** [name of the file, quest], for the test that a file is named after its quest */
export const storyFiles = (): [string, Quest][] => sorted.map(([path, q]) => [path.split('/').pop()!.replace('.json', ''), q]);
