import type { GoalKind } from '../goals';

/** a press at that place (play/ask.ts): a click, a knock, a wheel to wind. The hands say when it is done */
export default { do: 'press', needs: { at: 'name', ask: 'ask' } } satisfies GoalKind;
