// Props of the Red Door from the art catalogue, in lists of their own: a place fetches only the lists it needs.
// They are drawn and placed as catalogue.ts tells it:
//
//   const props = await openStreet(), g = new Green();
//   g.at([1.2, 0, -3], 90, () => props.put(g, 'poster-stand'));
//   place.things = [props.mesh(g)];
//
// `opera-poster`, `barber-pole`, `house-door`, `double-door` and `door-lamp` go on a wall. The doors are shut, .3 m deep, their windows lit; the last three are home.ts' own.
// `enamel-lamp`, `coat` and `jacket` have it at their top, so that they can swing. `gate` is bare: hang lanterns at GATE_HOOKS.
import { opener, type PropFacts } from './catalogue';
import homesBin from './red-door-homes.bin?url';
import homes from './red-door-homes.json';
import homesPage from './red-door-homes.ktx2?url';
import streetBin from './red-door-street.bin?url';
import street from './red-door-street.json';
import streetPage from './red-door-street.ktx2?url';
import theatreBin from './red-door-theatre.bin?url';
import theatre from './red-door-theatre.json';
import theatrePage from './red-door-theatre.ktx2?url';

export type StreetName = keyof typeof street.props;
/** the theatre's street and terrace */
export const STREET = street.props as unknown as Readonly<Record<StreetName, PropFacts>>;
export const openStreet = opener(STREET, streetBin, streetPage);
/** under the gate's beam, seen from its foot */
export const GATE_HOOKS: readonly (readonly [number, number, number])[] = [[-.525, 2.42, 0], [.525, 2.42, 0]];

export type HomesName = keyof typeof homes.props;
/** what stands in the flats, and on their roofs */
export const HOMES = homes.props as unknown as Readonly<Record<HomesName, PropFacts>>;
export const openHomes = opener(HOMES, homesBin, homesPage, 'red-door-homes');

export type TheatreName = keyof typeof theatre.props;
/** the stage, what is behind it, and the cloakroom */
export const THEATRE = theatre.props as unknown as Readonly<Record<TheatreName, PropFacts>>;
export const openTheatre = opener(THEATRE, theatreBin, theatrePage);
