import type { Lane } from '../lanes';
import { BOWL, BALANCE } from '../meal-rail/orders';
import { lids, windows } from './jobs';
import { stops } from './places';
import { EMPTY, open, supper } from './supper';
import { timetable } from './timetable';

export default {
  name: 'Kitchen Line', stops, open, work: [supper, lids, windows, timetable],
  scene: () => import('./scene'),
  clues: [
    { at:'returns', word:'Read the mark under the bowl', read(life,hour) {
      if (life.read(EMPTY)?.choice !== 'relay') return;
      const bowl=life.read(BOWL), spoon=life.read(BALANCE);
      if ((bowl && !bowl.result) || (spoon && !spoon.result)) return;
      return hour>=5 && hour<21 ? 'One red rim to three blue. Yan sends an extra for the hand at the far end.' :
        'Stacked mouth down beside the locked hatch. A clean red rim for the hand at the far end.';
    } },
    { at:'leaf', word:'See who is sitting in', read(life,hour) {
      const choice=life.read(EMPTY)?.choice;
      if (choice==='table') return hour>=21 || hour<4 ?
        'Under the leaf, a row of porters’ caps. Somebody has shaken the flour out of Yan’s apron.' :
        'Two loops on the hinge. The night porters can put the leaf up with one hand.';
      if (choice==='relay') return 'There goes the stack. Look for the red rim on the scullery shelf at the 211 m meal bridge.';
    } },
  ],
} satisfies Lane;
