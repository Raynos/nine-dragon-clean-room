// Mission 5, Nine O'Clock, for the page that plays missions (pages/one, ?m=5): which place each of its beats is in, and what is played there.
// The order is m5.ts; the places are m5-places.ts; Foreman Wu is m5-wu.ts and m5-hall.ts; nine o'clock is m5-nine.ts.
import { film } from '../../pages/one/film';
import type { Beat, Cue, Mission } from '../../pages/one/types';
import { M5, type M5Beat } from './m5';
import { gallery, gate, glide, goodnight, hall, house, lights, peopled, step, strip, unopened } from './m5-beats';
import { collar, rowsOf, wu } from './m5-hall';
import { nine } from './m5-nine';
import { home, switchHall, theatreRoof, valley } from './m5-places';

const beats: Record<M5Beat, Beat> = { unopened, gallery, gate, hall, wu, collar: film('collar', collar), strip, lights, glide, step, house, goodnight, nine: film('nine', nine) };
/** where there is somebody to fight; in all the others his sword is on his back */
const DRAWN: readonly string[] = ['gate', 'hall', 'wu'] satisfies M5Beat[];
const starts = Object.fromEntries(Object.entries(beats).map(([id, b]) => [id, (c: Cue) => { c.game.armed = DRAWN.includes(id); if ('bridge' in c.game.marks) rowsOf(c.game); /* (its steam rises from the first moment) */ return b(c); }])) as Record<M5Beat, Beat>;
export const mission: Mission = {
  id: 'm5', beats: M5, starts, places: { home: { build: home }, switch: { build: switchHall }, steps: { build: valley }, roof: { build: theatreRoof } },
  scenes: { gate: 'bridge', hall: null, wu: 'wu-fight', collar: null, house: 'house', goodnight: 'nine', nine: null }, streets: { glide: 'street-before' }, after: 'street-after', retry: { wu: 'wu-fight' }, ends: 'talk', opened: peopled,
  // (the places are built for this page and are no cuts of the drawn city yet)
  plain: ['unopened', 'gallery', 'glide', 'house'] satisfies M5Beat[],
};
