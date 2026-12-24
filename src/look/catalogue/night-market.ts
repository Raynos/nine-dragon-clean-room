// Things for the Night Market, out of the art catalogue: a food counter with a noodle stove, a wok and a stock pot to put on it, a tea stall, tables,
// lanterns and signs that glow, and the stalls that are there to look at: sugar fruit, masks, kites, goldfish, birds, a shadow play.
//
//   const props = await openNightMarket(), g = new Green();
//   g.at([4, 0, 20], 90, () => props.put(g, 'food-counter'));
//   g.at([-3, 3.2, 26], -90, () => props.put(g, 'night-sign', { paint: 'red' }));
//   things.push(props.mesh(g));
//
// All have their front to +z and the middle of their foot at the origin. `snack-lantern` and `night-sign` go on a wall and reach out of it.
// `masks` stand on the three shelves of `mask-cabinet`: the same place, 0.225 m higher. The top of `food-counter` is at 1.00 m.
import { opener, type PropFacts } from './catalogue';
import binUrl from './night-market.bin?url';
import list from './night-market.json';
import pageUrl from './night-market.ktx2?url';

export type NightMarketName = keyof typeof list.props;
export const NIGHT_MARKET = list.props as unknown as Readonly<Record<NightMarketName, PropFacts>>;
export const openNightMarket = opener(NIGHT_MARKET, binUrl, pageUrl, 'night-market');
