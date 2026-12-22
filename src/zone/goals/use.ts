import type { GoalKind } from '../goals';

/** a press, a hold or a carry at that place. The hands say when it is done */
export default { do: 'use', needs: { at: 'name', verb: 'name' } } satisfies GoalKind;
