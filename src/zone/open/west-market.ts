// Manual work uses the hand while the order book keeps the same objective,
// at the bridge, over the district line and on the way back up the stair.
import { hands } from '../neighbourhood/west-market/hands';
import { porterPass } from '../neighbourhood/west-market/pass';
import type { Part } from '../open';
import { streetLife } from '../street-life';

export default {
  id: 'market-hands', places: ['city'],
  begin(o) {
    if (o.inside) return;
    const life=streetLife(o.visit), hand=hands(o,life), pass=porterPass(o,life);
    return {
      tick(dt) { pass.tick(); hand.tick(dt); },
      end() { pass.end(); hand.end(); },
    };
  },
} satisfies Part;
