// Hum Street's set: what the cable men put up. A switch cabinet, meters, boxes, cables, conduits, a street pole, radios, speakers, fans, lamps, a repair sign;
// four open umbrellas of oiled paper, closed ones, a mending frame; a transformer, a cable drum, and the switch hall's steel door in four pieces.
// The switch cabinet, signal lamp, cage lamp, socket, speaker, cables, conduits and pole are our own (tools/look/catalogue/things.py), so are the open umbrellas,
// transformer, drum and door (hum.py); the rest is out of the art catalogue.
//
//   const props = await openHumStreet(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'switch-cabinet'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot, front to +z; things for a wall have it in the middle of their back, at the lowest point; `shop-lamp` hangs from its top.
// `cables` and `conduits` go end to end every 2 m and 1.2 m. The wires of `street-pole` start at x +-.6 and +-.32, y 5.59 and x +-.45 and +-.17, y 5.14.
// The lamps glow but throw no light. `extractor` and `desk-fan` have 4,000 and 4,700 triangles: near ones only, far off their flat form.
// The open umbrellas hang from their tip. The door fills a gap of 2.66 by 3.06 m, .5 m deep. From the foot of the gap's back, in its middle:
//   hall-frame at [0, 0, 0]; hall-leaf-left at [-.6, .02, .3], hall-leaf-right at [.6, .02, .3], hall-lever at [0, 1, .32], as long as it is shut.
//   A leaf turns about its hinge: g.at([-1.195, .02, .3], angle, () => g.at([.595, 0, 0], 0, () => props.put(g, 'hall-leaf-left'))), the right one mirrored.
import { opener, type PropFacts } from './catalogue';
import binUrl from './hum-street.bin?url';
import list from './hum-street.json';
import pageUrl from './hum-street.ktx2?url';

export type HumStreetName = keyof typeof list.props;
export const HUM_STREET = list.props as unknown as Readonly<Record<HumStreetName, PropFacts>>;
export const openHumStreet = opener(HUM_STREET, binUrl, pageUrl);
