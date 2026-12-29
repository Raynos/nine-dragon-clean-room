import type { Scenery } from '../scenery';
import { kitchens } from './pier';
import { stops } from './places';
import { rig } from './rig';
import { afterSix } from './shift';
import { slipWay } from './slip';
import { lastTable, relay } from './table';
import { trail } from './trail';
import { washer } from './washer';

export function show(street: Scenery) {
  // The receiving shelf and the trestle are in separate streaming ranges.
  if (street.o.near(stops.returns,74)) return relay(street);
  kitchens(street);
  washer(street);
  slipWay(street);
  trail(street);
  lastTable(street);
  afterSix(street);
  rig(street);
}
