import type { GoalKind } from '../goals';

/** get on that lift, train or cable car */
export default { do: 'ride', needs: { on: 'name' }, holds: (g, f) => f.aboard(g.on as string) } satisfies GoalKind;
