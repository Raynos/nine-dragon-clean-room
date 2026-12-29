// No city tick or prompt. The loaded tile-post picture asks for the
// current hour only beside the treadle, far from a named room.
import { attend } from '../../districts/tile-post/potters-shade-hours';
import type { Part } from '../open';

export default {
  id: 'potters-shade', places: ['city'],
  begin(o) {
    if (!o.inside) return { end: attend(o.game.hero, o.visit) };
  },
} satisfies Part;
