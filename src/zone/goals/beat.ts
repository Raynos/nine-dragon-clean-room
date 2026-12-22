import type { GoalKind } from '../goals';

/** beat these foes: a camp, or people the quest sent */
export default { do: 'beat', needs: { foes: 'name' }, holds: (g, f) => f.beaten(g.foes as string) } satisfies GoalKind;
