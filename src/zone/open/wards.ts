import { hands } from '../neighbourhood/white-wards/hands';
import type { Part } from '../open';

// Follow the city-wide order to the meter counter. Only the ward landings
// and the back of the eye need the player's hands.
export default {
  id: 'wards', places: ['white-wards', 'ring-above'], begin: hands,
} satisfies Part;
