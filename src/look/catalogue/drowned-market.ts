// The Drowned Market's set: a flat boat with its pole, traps, a net, a diver's gear, tanks and pumps, crates, buckets, and lamps for a flooded, dark hall.
// The boat, pole, trap, net, crate and diving gear are our own (tools/look/catalogue/things.py), the rest is out of the art catalogue.
//
//   const props = await openDrownedMarket(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'market-boat'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot, front to +z; things for a wall have it in the middle of their back, at the lowest point (the net too: it hangs 1.37 m).
// `market-boat` is 5 m long with its bow at +z, its floor at .06 and its rim at .42; let it lie .12 in the water. `boat-pole` lies along x.
// `knee-lamp` is .97 high. The lamps glow but throw no light. `fish-tank` has no glass in front, so nothing is drawn through it.
import { opener, type PropFacts } from './catalogue';
import binUrl from './drowned-market.bin?url';
import list from './drowned-market.json';
import pageUrl from './drowned-market.webp';

export type DrownedMarketName = keyof typeof list.props;
export const DROWNED_MARKET = list.props as unknown as Readonly<Record<DrownedMarketName, PropFacts>>;
export const openDrownedMarket = opener(DROWNED_MARKET, binUrl, pageUrl);
