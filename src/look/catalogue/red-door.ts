// Props of the Red Door from the art catalogue, in lists of their own: a place fetches only the lists it needs.
// They are drawn and placed as catalogue.ts tells it:
//
//   const props = await openStreet(), g = new Green();
//   g.at([1.2, 0, -3], 90, () => props.put(g, 'poster-stand'));
//   place.things = [props.mesh(g)];
//
// `opera-poster` and `barber-pole` go on a wall. `lantern-string` hangs: its origin is its lowest point, its rope's ends are at the top.
// `enamel-lamp` hangs too, but its origin is its eye at the top, so that it can swing.
import { opener, type PropFacts } from './catalogue';
import homesBin from './red-door-homes.bin?url';
import homes from './red-door-homes.json';
import homesPage from './red-door-homes.webp';
import streetBin from './red-door-street.bin?url';
import street from './red-door-street.json';
import streetPage from './red-door-street.webp';

export type StreetName = keyof typeof street.props;
/** the theatre's street and terrace */
export const STREET = street.props as unknown as Readonly<Record<StreetName, PropFacts>>;
export const openStreet = opener(STREET, streetBin, streetPage);

export type HomesName = keyof typeof homes.props;
/** what stands in the flats, and on their roofs */
export const HOMES = homes.props as unknown as Readonly<Record<HomesName, PropFacts>>;
export const openHomes = opener(HOMES, homesBin, homesPage);
