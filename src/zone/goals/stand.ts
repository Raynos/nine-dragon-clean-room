import type { GoalKind } from '../goals';

/** the one step of a quest that stands over the whole story (Quest.stands). Nothing he does ends it */
export default { do: 'stand', needs: {}, holds: () => false } satisfies GoalKind;
