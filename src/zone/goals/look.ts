import type { GoalKind } from '../goals';

/** look at it for a full second (play/look.ts) */
export default { do: 'look', needs: { at: 'name' }, holds: (g, f) => f.looked(g.at as string) } satisfies GoalKind;
