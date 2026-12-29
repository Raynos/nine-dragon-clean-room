// A moved household, their old chalk measure and a school bag which keeps missing its stop.
import cityHours from '../../../../story/city-hours.json';
import { bell, local } from '../../../districts/bell-school/site';
import { mark } from '../../../districts/the-well-west/where';
import { on, toCity } from '../../../districts/the-well/where';
import { settledBy } from '../../city/district';
import type { Lane } from '../lanes';
import type { Work } from '../work';

const ring = (angle: number, r: number, level = 211) => toCity(...on(angle, r, level - 211 + .05));
export const stops = {
  window: bell.stand, board: bell.room, below: local(-2.202, .05, 1.05),
  railing: bell.stair, plank: bell.planks, air: bell.air,
  old: ring(68, 36), home: ring(68, 36, 196), pulley: ring(114, 35, 196),
  rack: ring(87, 36.5), tap: ring(50, 36),
  supper: ring(-7, 36.45), damp: ring(-9, 36.5, 196), shop: ring(-21, 36.5),
  lamp: ring(-21, 36.5, 196), chase: ring(-45, 37.5),
  solo: ring(0, 36.5, 196), empty: ring(-92, 36, 196), relight: ring(-67, 36.5, 196),
  shoe: mark(20, 1.2, 0).at, seat: mark(6.85, 2.45, 0).at, wax: ring(-16.2, 37.2),
};
export const WINDOW = 'tale/the-well/window', TILE = 'job/the-well/tile', LOAD = 'job/the-well/baskets', WAX = 'secret/the-well/seat';

export const windowRun: Work = {
  id: WINDOW, name: 'A Window for the Bell', kind: 'side', first: 'miss',
  turns: {
    miss: { at: 'window', word: 'A bag comes round again', hint: 'An ink stain, a broken buckle and a bell that never rings. “Wait here,” says Lok-yin. “You’ll see that very bag again.”',
      acts: [{ label: 'Count it past the window', next: 'third', who: 'lok-yin' }] },
    third: { at: 'window', word: 'Watch for the ink stain', direct: true, hint: 'Stand by the brass latch on the upper walk. Hold to catch the bag on its third pass.',
      tool: { kind: 'bell', stops: ['first pass', 'away', 'second pass', 'away', 'third pass'], aim: 4, do: 'Catch the buckle', pace: 1.36 },
      acts: [{ label: 'Catch', next: 'in', load: 'stained-bag', reply: 'Three stops on the line and nobody takes it. There is chalk inside this room, starting at knee height.' }] },
    in: { at: 'board', word: 'Read the school marks', direct: true, hold: .42, hint: 'Step through the open classroom with the bell over its window. Start at the lowest chalk line.',
      acts: [{ label: 'Measure', next: 'out', reply: 'Three knuckles above the sill when she started. Six now. Another set of marks faces the stair.' }] },
    out: { at: 'window', word: 'Match the marks outside', hint: 'The outside of the window has two rows of strokes, with an old address cut into the chalk.',
      acts: [{ label: 'Follow the three strokes', tryAgain: 'Three would send the bag back to the children’s room. The chalk inside was six knuckles high.' },
        { label: 'Trace the six strokes', next: 'basket', load: 'chalk-address', reply: 'Six. The smudged line leads under the school. Take the stair inside, then look for the return wheel.' }] },
    basket: { at: 'below', word: 'Release the return basket', direct: true, hold: .58, hint: 'Find the pulley below the school window on the lower walk.',
      acts: [{ label: 'Release', next: 'old', load: 'red-thread', reply: 'The empty basket goes past the open stair, towards the crooked bridge. A red knot marks the old window.' }] },
    old: { at: 'old', word: 'Knock at the red knot', direct: true, hint: 'Follow the inside rail past the bridge to the red knot, on the 211 m ring.',
      acts: [{ label: 'Knock', next: 'home', reply: '“We moved! One ring down.” A hand pokes out between the two towels below.' }] },
    home: { at: 'home', word: 'Give back the satchel', hint: 'Take the public stair to 196 m. Look up from the window below the red knot.',
      acts: [{ label: 'Pass the buckle through', next: 'pull', load: 'loose-end', reply: 'The child pulls a bell cord. A cut end slips past the sill. The other half still hangs beneath the school.' }] },
    pull: { at: 'pulley', word: 'Take the slack out', direct: true, hint: 'Stay at 196 m. Follow the red binding north round the rail and pull until the brass stops meet.',
      tool: { kind: 'dial', stops: ['loose end', 'one loop', 'two brass stops', 'a jam'], aim: 2, do: 'Ring from below' },
      acts: [{ label: 'Test the line', next: 'tie', load: 'bell-line', reply: 'A tiny answer overhead. Bring the line up the public stair to the planks at the school.' }] },
    tie: { at: 'plank', word: 'Choose who hears the bell', hint: 'At the plank entrance to Bell School, the porter offers the spool. There is enough for a common knot or a return line.',
      acts: [
        { label: 'Lash it to the house row', note: 'One pickup with supper. The neighbours hear every arrival, even at night.', hold: .6, choice: 'shared',
          reply: 'Six doors open together. At the noodle stall the first mother puts down a second bowl and waits for the others.' },
        { label: 'Thread a longer loop', note: 'A stop per home. The fast line takes a carrier to the far end of the terrace between loads.', hold: .6, choice: 'loop',
          reply: 'Only the right window rings. Look for the open brass loop past the chandler. It takes a line up to the terrace.' },
      ] },
  },
};

const tile: Work = {
  id: TILE, name: 'Rain Under the Counter', kind: 'job', first: 'rock',
  turns: {
    rock: { at: 'supper', word: 'A tile clicks underfoot', hint: 'Every order sets the broth rocking. A square of red tile lifts with the next customer’s heel.',
      acts: [{ label: 'Wedge it for the cook', next: 'drop', load: 'wet-wedge', reply: 'The underside is wet. Ming-kei works with wax on the ring below. Find the source first.' }] },
    drop: { at: 'damp', word: 'Watch the drops', hint: 'Stand below the cooking pots at 196 m. See which pipe drips when the cook draws water.',
      acts: [{ label: 'The broad copper pipe', tryAgain: 'Steam dries that one as you watch. One of the thinner joints has a white scale ring.' },
        { label: 'The narrow joint under the tank', next: 'mould', load: 'joint-size', reply: 'A thumb-wide gap. The candle maker can spare wax the thickness of a thumb.' }] },
    mould: { at: 'lamp', word: 'Pinch off a collar', direct: true, hold: .52, hint: 'At 196 m past the drips, look for the candle moulds on the rail.',
      acts: [{ label: 'Press', next: 'seal', load: 'wax-band' }] },
    seal: { at: 'damp', word: 'Tighten the collar', direct: true, hint: 'Fit the collar on the smaller pipe. Stop before it cuts through the wax.',
      tool: { kind: 'dial', stops: ['open', 'thumb tight', 'wax bulging'], aim: 1, do: 'Seal the joint' },
      acts: [{ label: 'Seal', next: 'reset', reply: 'The white ring is drying. The cook is still walking round that tile upstairs.' }] },
    reset: { at: 'supper', word: 'Bed the loose tile', direct: true, hold: .64, hint: 'Back up to the noodle counter. Sit the tile square on its wedge.',
      acts: [{ label: 'Tamp', choice: 'level', reply: 'The cook sets down a bowl right on the seam. The oil sits quite still.' }] },
  },
};

const baskets: Work = {
  id: LOAD, name: 'Before the Steam Lifts', kind: 'job', first: 'pair', again: 480,
  turns: {
    pair: { at: 'rack', word: 'A basket in each hand', hint: 'One tied in a square knot and one in a bow. Lok-yin has hot baskets for the ring below. A porter takes the long stair if you miss the steam.',
      acts: [{ label: 'Take the two loads', next: 'first', who: 'lok-yin', load: 'warm-pair' }],
      later: [{ hint: 'The moulds go across the ring this time. The smallest one bears a crescent stamp.',
        acts: [{ label: 'Wrap the candle moulds', next: 'first', who: 'ming-kei', load: 'mould-pair' }] }] },
    first: { at: 'solo', word: 'Read the window tie', hint: 'Go down to 196 m and round to the window beneath the stop. A bow means a child is waiting.',
      acts: [{ label: 'The square knot', tryAgain: '“That’s mine!” A man in a cap calls from the west. The ribbon goes here.' },
        { label: 'The bow', next: 'second', load: 'square-knot' }],
      later: [{ at: 'lamp', word: 'Read the edge of the mould', hint: 'Find Ming-kei on the lower street. The hollow crescent goes back to its maker.',
        acts: [{ label: 'The crescent', next: 'second', load: 'square-stamp' }, { label: 'The square', tryAgain: '“Over here!” The far stall has a square of wax hanging from the shutter.' }] }] },
    second: { at: 'empty', word: 'Hand up the other basket', direct: true, hold: .35, hint: 'Follow the west arc at 196 m to the cap hanging under the long deck.',
      acts: [{ label: 'Pass it through', choice: 'warm', reply: 'A cap comes off in thanks. There is a hot towel folded in the empty basket.' }],
      after: { seconds: 102, change: { at: 'relight', word: 'Warm the parcel again', hold: 1.12,
        hint: 'The steam has lifted. The porter offers hot water by the western rail at 196 m. Take the long way or wait here.',
        acts: [{ label: 'Reheat', next: 'slow', load: 'fresh-towel', reply: 'He wraps the basket in two towels and walks ahead. Take as long as you need now.' }] } },
      later: [{ at: 'home', after: undefined, word: 'Set the mould in the frame', hint: 'The open frame is on the far side of this ring, below the old classroom window.',
        acts: [{ label: 'Lock the square', choice: 'cast', reply: 'A square candle with six inches to burn. They keep it by the bed for the next power cut.' }] }] },
    slow: { at: 'empty', direct: true, hold: .34, word: 'Hand over the warm basket', hint: 'Follow the porter round the western curve to the cap on the hook.',
      acts: [{ label: 'Deliver', choice: 'reheated', reply: 'Still warm after all that. The man asks you to thank the porter.' }] },
  },
};

const mould: Work = {
  id: WAX, name: 'The Address in the Wax', kind: 'secret', first: 'wind',
  turns: {
    wind: { at: 'shoe', word: 'Watch the tied shoes', hint: 'The left shoe swings east, against the wind. A string runs back under the weighing bench.',
      acts: [{ label: 'Take the loose end', next: 'bench' }] },
    bench: { at: 'seat', word: 'Pull the string from the seat', direct: true, hold: .54, hint: 'Walk back to the first weighing platform. A seat is wedged behind it.',
      acts: [{ label: 'Pull', next: 'melt', reply: 'One short, one long and a hooked stroke on the wax. The same bars hang by the chandler, back on the ring.' }] },
    melt: { at: 'wax', word: 'Read the old address', hint: 'Match the wax stripes above the rope shop. One mark points behind its back wall.',
      acts: [{ label: 'The short hook', choice: 'address', reply: 'A former seat number. Look behind the chandler’s house, through the gap between the two trusses.' },
        { label: 'The long hook', tryAgain: 'That is the number of a seat outside the toll yard. The first stroke here is short.' }] },
  },
};

export const windowHours = () => settledBy().includes(cityHours.rent);
export default {
  name: 'The Well', stops, work: [windowRun, tile, baskets, mould], open: windowHours, scene: () => import('./scene'),
  clues: [
    { at: 'railing', word: 'Listen for the school', read: life => {
      const answer = life.read(WINDOW)?.choice;
      return answer === 'shared' ? 'One long ring at the noodle pots. A whole landing answers.' : answer === 'loop'
        ? 'Little brass tongues, one per floor. A spare loop opens at the west end of the terrace.'
        : 'A small bell hangs over the upper school window. Nobody has heard it for a week.';
    } },
    { at: 'chase', word: 'Read the carrier’s knot', read: life => life.read(WINDOW)?.choice === 'loop'
      ? 'When the pennant stands out, take the brass iron above the far rail. The line is kept clear between loads.' : undefined },
    { at: 'air', word: 'Read the class roll', read: (_, hour) => hour < 7 || hour >= 17
      ? 'Madam Tsang has rubbed off the totals. Below them a child has counted the evening lamps instead.'
      : 'Five rows of names, three missing. A porter has added their new floor numbers with the corner of a candle.' },
  ],
} satisfies Lane;
