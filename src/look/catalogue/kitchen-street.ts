// Things for the street of the Kitchen Line, out of the art catalogue: a noodle stove, a hood with its duct, counters, a sink, a warm cabinet, racks,
// pots and steamers, a window that bowls go out of, and the tray of a lift for bowls.
//
//   const props = await openKitchenStreet(), g = new Green();
//   g.at([-3, 0, 14], 90, () => props.put(g, 'prep-counter'));
//   g.at([2, 0, 14], 0, () => props.put(g, 'low-stool', { paint: 'blue' }));
//   things.push(props.mesh(g));
//
// All have their front to +z. The origin is the middle of the back at the lowest point, only `stock-pot`, `steamers`, `round-table` and `low-stool`
// have it in the middle of the foot. `hood` and `duct` have their lowest point at the origin: hang them as high as they should be.
import { opener, type PropFacts } from './catalogue';
import binUrl from './kitchen-street.bin?url';
import list from './kitchen-street.json';
import pageUrl from './kitchen-street.ktx2?url';

export type KitchenStreetName = keyof typeof list.props;
export const KITCHEN_STREET = list.props as unknown as Readonly<Record<KitchenStreetName, PropFacts>>;
export const openKitchenStreet = opener(KITCHEN_STREET, binUrl, pageUrl, 'kitchen-street');
