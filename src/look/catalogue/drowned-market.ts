// The Drowned Market's set: a flat boat with its pole, two laden ones, traps, a net, a diver's gear, tanks and pumps, crates, buckets, lamps, a mooring post,
// goods for stalls (fish and shells on ice, dried fish), and what hangs between the pillars: dried fish and squid, a scale, a price board, a lamp.
// fish-tank, tank-pump, fish-slab, buckets, bird-lamp, knee-lamp, lifebuoy and umbrella are out of the art catalogue, the rest is our own
// (tools/look/catalogue/things.py and fish.py).
//
//   const props = await openDrownedMarket(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'market-boat'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot, front to +z; things for a wall have it in the middle of their back, at the lowest point (the net too: it hangs 1.37 m).
// `market-boat` is 5 m long with its bow at +z, its floor at .06 and its rim at .42; let it lie .12 in the water. `boat-pole` lies along x.
// `knee-lamp` is .97 high. The lamps glow but throw no light. `fish-tank` has no glass in front, so nothing is drawn through it.
// `goods-boat` and `noodle-boat` have the hull of `market-boat`. `ice-fish`, `ice-shells` and `dried-stall` are 1.6 by .9 m, for a block .9 m high.
// What hangs has its origin at its top: `dried-fish-bar` in the middle of its bar, `market-scale` at its hook, `shade-lamp` where its cable begins.
// `shade-lamp-bulb` has the lamp's origin: put it at the same place where the lamp burns. `lamp-cable` is 1.2 m long.
import { opener, type PropFacts } from './catalogue';
import binUrl from './drowned-market.bin?url';
import list from './drowned-market.json';
import pageUrl from './drowned-market.ktx2?url';

export type DrownedMarketName = keyof typeof list.props;
export const DROWNED_MARKET = list.props as unknown as Readonly<Record<DrownedMarketName, PropFacts>>;
export const openDrownedMarket = opener(DROWNED_MARKET, binUrl, pageUrl);
