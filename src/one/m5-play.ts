// Mission 5, Nine O'Clock, for the page that plays missions (pages/one, ?m=5): which place each of its beats is in, and what is played there.
// The order is m5.ts; the places are m5-places.ts; Foreman Wu is m5-wu.ts and m5-hall.ts; nine o'clock is m5-nine.ts.
import { film } from '../../pages/one/film';
import type { Beat, Mission } from '../../pages/one/types';
import { M5, type M5Beat } from './m5';
import { gallery, gate, glide, goodnight, hall, house, lights, step, strip, unopened } from './m5-beats';
import { collar, wu } from './m5-hall';
import { nine } from './m5-nine';
import { home, switchHall, theatreRoof, valley } from './m5-places';

const starts: Record<M5Beat, Beat> = { unopened, gallery, gate, hall, wu, collar: film('collar', collar), strip, lights, glide, step, house, goodnight, nine: film('nine', nine) };
export const mission: Mission = {
  id: 'm5', beats: M5, starts, places: { home: { build: home }, switch: { build: switchHall }, steps: { build: valley }, roof: { build: theatreRoof } },
  scenes: { gate: 'bridge', hall: null, wu: 'wu-fight', collar: null, house: 'house', goodnight: 'nine', nine: null }, streets: { glide: 'street-before' }, after: 'street-after', retry: { wu: 'wu-fight' }, ends: 'talk',
  // (the places are built for this page and are no cuts of the drawn city yet)
  plain: ['unopened', 'gallery', 'glide', 'house'] satisfies M5Beat[],
};
