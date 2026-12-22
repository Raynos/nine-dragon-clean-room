import type { GoalKind } from '../goals';

/** go on until the counter says that on that line */
export default { do: 'count', needs: { line: 'name', to: 'number' }, holds: (g, f) => (f.count(g.line as string) ?? -Infinity) >= (g.to as number) } satisfies GoalKind;
