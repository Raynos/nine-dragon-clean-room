// One set of returns stays on its own street while the player crosses district
// boundaries. It owns only the hands at the seven counters, never a district's event.
import type { Part, Zone } from '../open';

export default {
  id: 'handovers', places: ['city'],
  async begin(o: Zone) {
    if (o.inside || o.place!=='city' || !o.visit?.file?.mine) return;
    return (await import('../public/handovers')).handovers(o);
  },
} satisfies Part;
