import type { Part } from '../open';
import { nearWash } from '../bird-wash/near';

export default {
  id: 'bird-wash', places: ['city'],
  begin(o) {
    if (!o.inside) return nearWash(o);
  },
} satisfies Part;
