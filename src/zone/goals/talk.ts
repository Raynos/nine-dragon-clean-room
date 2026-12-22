import type { GoalKind } from '../goals';

/** hear somebody to the end. `talk` names the lines. The talk box says when it is over */
export default { do: 'talk', needs: { to: 'name', talk: 'name' } } satisfies GoalKind;
