import type { GoalKind } from '../goals';

/** The player decides, and it is kept: quests.choose(). The step's id is the name of the choice. `talk`: the talk it is made in
 *  (quests.heard()). `changes`: without one, each option is held this many seconds */
export default { do: 'choose', needs: { at: 'name', options: 'options' } } satisfies GoalKind;
