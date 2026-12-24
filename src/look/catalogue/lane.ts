// Things for a street of small shops, out of the art catalogue: fronts, a stall with a roof, a street altar, a stone guardian, planted jars,
// letter boxes, a meter, signs on iron arms, an awning, a bicycle, crates and baskets.
//
//   const props = await openLane(), g = new Green();
//   g.at([-4.4, 0, 12], 90, () => props.put(g, 'letter-boxes'));
//   things.push(props.mesh(g));
//
// All have their front to +z and the middle of their foot at the origin; `letter-boxes`, `meter`, `tea-plaque`, `wheel-sign` and `awning` go
// on a wall (the middle of their back, at their lowest point), and the two signs reach out from it. The three fronts are whole little houses with
// a room behind the glass, 2.4 m deep: they need a gap between two walls. The awning comes in red, ochre and grey (`paint`).
import { opener, type PropFacts } from './catalogue';
import binUrl from './lane.bin?url';
import list from './lane.json';
import pageUrl from './lane.ktx2?url';

export type LaneName = keyof typeof list.props;
export const LANE_PROPS = list.props as unknown as Readonly<Record<LaneName, PropFacts>>;
export const openLane = opener(LANE_PROPS, binUrl, pageUrl, 'lane');
