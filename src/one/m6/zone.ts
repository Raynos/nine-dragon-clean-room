// Where in the city mission 6 begins: at the steps of the Red Door. It names no end: the house is down when it is over, and the stair street cannot show that
// yet (`game.show('red-door', 'fallen')`, when it is there). Until then the mission closes with its own last picture. No import but the type.
import type { ZoneOf } from '../../../pages/one/types';
export const zone: ZoneOf = { begins: { place: 'stair-street', at: 'red-door', word: 'Begin: One More Cut' } };
