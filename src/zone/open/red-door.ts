import { card } from '../../districts/mask-yard/card';
import { sight } from '../neighbourhood/red-door/sight';
import type { Part } from '../open';
import { streetLife } from '../street-life';

// The secret alone needs the bearing of the live camera. Let the common
// order book handle every paid action, including the two hand tools.
export default {
  id:'saw-cuts', places:[card.id], beside:true,
  begin(o) {
    if(!o.inside) return sight(o,streetLife(o.visit));
  },
} satisfies Part;
