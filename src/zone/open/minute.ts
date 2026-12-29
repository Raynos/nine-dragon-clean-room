// Only the moving loads and the untracked gesture need hands of their own.
// Ordinary orders stay in the neighbourhood book across district borders.
import { towerHours } from '../neighbourhood/four-towers/orders';
import { workshop } from '../neighbourhood/four-towers/workshop';
import type { Part } from '../open';
import { streetLife } from '../street-life';

export default {
  id: 'minute', places: ['city'],
  begin(o) {
    if (!o.inside) return workshop(o, streetLife(o.visit), towerHours);
  },
} satisfies Part;
