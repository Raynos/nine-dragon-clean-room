import type { GoalKind } from '../goals';

/** the player decides, and it is kept: quests.choose(). The step's id is the name of the choice */
export default { do: 'choose', needs: { at: 'name', options: 'options' } } satisfies GoalKind;
