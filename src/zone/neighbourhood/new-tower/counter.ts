// The streamed street borrows a separate set of offers. Retiring a
// street clears just these hands, leaving the other counters untouched.
import type { Zone } from '../../open';
import type { Visit } from '../../visit';

const active = new WeakMap<Visit, Zone>();
export function introduce(o: Zone) {
  active.set(o.visit, o);
  return () => {
    if (active.get(o.visit) === o) active.delete(o.visit);
    o.offers([]);
  };
}
export const counter = (visit: Visit) => active.get(visit);
