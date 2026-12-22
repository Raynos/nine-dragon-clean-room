// Where in the city mission 3 begins, at the foot of its own stair, and where he stands when it is over. No import but the type: the street reads this without loading the mission.
import type { ZoneOf } from '../../../pages/one/types';
export const zone: ZoneOf = { begins: { place: 'stair-street', at: 'foot', word: 'Begin: The Door' }, ends: { place: 'stair-street', spot: 'red-door' } };
