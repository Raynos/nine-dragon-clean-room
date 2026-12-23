// Things for the West Market of the porters, out of the art catalogue: its gate, a gate with two lanterns, a hoist, slings, scales, a grain stall, a
// tea counter, signs and cloth, and loads: baskets, sacks, ropes, jars and fruit. Nothing here has wheels.
//
//   const props = await openWestMarket(), g = new Green();
//   g.at([0, 0, 30], 0, () => props.put(g, 'market-gate'));
//   things.push(props.mesh(g));
//
// All have their front to +z and the middle of their foot at the origin. `grain-sign` goes on a wall, `dried-peel` hangs from its top. The silk of
// the lanterns glows. `market-gate` stands on two columns, 4.88 m over all, and says West Market to +z and a blessing to -z.
// `porters-board` counts loads in chalk, five strokes to a sign: what comes up on its front, what goes down on its back.
import { opener, type PropFacts } from './catalogue';
import binUrl from './west-market.bin?url';
import list from './west-market.json';
import pageUrl from './west-market.ktx2?url';

export type WestMarketName = keyof typeof list.props;
export const WEST_MARKET = list.props as unknown as Readonly<Record<WestMarketName, PropFacts>>;
export const openWestMarket = opener(WEST_MARKET, binUrl, pageUrl);
