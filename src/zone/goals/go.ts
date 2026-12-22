import type { GoalKind } from '../goals';

/** be there, on his feet. `within`: metres, 6 unless said */
export default {
  do: 'go', needs: { at: 'name' },
  holds: (g, f) => f.calm && f.near(g.at as string, (g.within as number | undefined) ?? 6, 3),
} satisfies GoalKind;
