import { neighbours } from '../../zone/rooms/street/neighbours';
import { houses } from './shapes';
import { street } from './site';

export const zone = neighbours(street, houses(), {
  'chessboard': ['home', 'Keeping a place', 'Look at the game on the sill',
    'We scratch the positions into clay when we hear the warning.',
    'My aunt takes the board upstairs. I bring the river.'],
  'drying-shelf': ['drawers', 'Flood mail', 'Slide out the shallow tray',
    'There were three letters stuck together under the shelf.',
    'The name on the first is here in the shop. I will set the rest out to dry.'],
  'raft': ['dice', 'Passage money', 'Throw for the crossing',
    'Two rafts, one rope. The lower throw takes the downstream boat.',
    'There is a spare coin in the boat box for whoever hauls it back.'],
});
