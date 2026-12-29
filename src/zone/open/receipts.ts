// A worker crossing a district line can still see what the neighbours received.
import type { Part, Zone } from '../open';

export default {
  id: 'receipts', places: ['city'],
  async begin(o: Zone) {
    if (o.inside || o.place!=='city' || !o.visit?.file?.mine) return;
    return (await import('../public/receiving')).receipts(o);
  },
} satisfies Part;
