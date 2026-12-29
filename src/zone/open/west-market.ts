// Manual work uses the hand while the order book keeps the same objective,
// at the bridge, over the district line and on the way back up the stair.
import { hands } from '../neighbourhood/west-market/hands';
import type { Part } from '../open';
import { streetLife } from '../street-life';

export default {
  id: 'market-hands', places: ['city'],
  begin(o) {
    if (!o.inside) return hands(o, streetLife(o.visit));
  },
} satisfies Part;
