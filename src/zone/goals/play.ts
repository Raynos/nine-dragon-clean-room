import type { GoalKind } from '../goals';

/** a scene, or a game of its own such as a race or a hand of cards: whoever runs it says when it is over */
export default { do: 'play', needs: { what: 'name' } } satisfies GoalKind;
