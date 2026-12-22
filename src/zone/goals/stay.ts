import type { GoalKind } from '../goals';

/** stay there and watch or listen for `secs`. A fight stops the count, and leaving starts it again */
export default {
  do: 'stay', needs: { at: 'name', secs: 'number' },
  holds(g, f, memo) {
    if (!f.near(g.at as string, (g.within as number | undefined) ?? 8, 4)) memo.t = 0;
    else if (f.calm) memo.t += f.dt;
    return memo.t >= (g.secs as number);
  },
} satisfies GoalKind;
