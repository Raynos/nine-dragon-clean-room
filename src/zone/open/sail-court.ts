// Only lend the visit. The court and its flyer live with the loaded
// street, even when seen over the cliff from outside the makers' box.
import { lend } from '../../districts/kite-makers/sail-court-book';
import type { Part } from '../open';

export default {
  id: 'sail-court', places: ['city'],
  begin(o) {
    if (o.visit && o.game?.scene) return { end: lend(o.game.scene, o.visit) };
  },
} satisfies Part;
