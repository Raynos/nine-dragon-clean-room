// Temple Street's second set, for its workshops: incense pasted, dried and carted off, candles cast and stored, the porters' bier, the bell by the rail. All our
// own (tools/look/catalogue/yard.py). Nothing is written on any of it. One draw for all of it.
//
//   const props = await openYard(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'pasting-table'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot; front to +z.
// - `pasting-table` 1.8 x .7, its top at .84: a tub of paste at -x, a kneaded heap, undipped sticks at +x. `drying-rack` 1.6 x .65, .55 high, six flat trays.
// - `bundle-cart` 1.65 long, .8 wide, 1 high, loaded with bundles; the red ends to +z, its handles to +x.
// - `candle-bench` 1.5 x .6, its top at .82: moulds, wax, wick. `candle-shelf` 1.25 wide, 1.57 high, .4 deep. `wax-crate` .66 x .46, one block beside it at +x.
// - `coffin-bier` 2.2 along x, .75 wide; a coffin lies on it at y .35.
// - `bell-frame` 1.2 wide between its feet, 1.52 high; the log hangs at -x, out to -.86, and strikes to +x. The bell's middle: x .06, y .9.
import { opener, type PropFacts } from './catalogue';
import binUrl from './yard.bin?url';
import list from './yard.json';
import pageUrl from './yard.ktx2?url';

export type YardName = keyof typeof list.props;
export const YARD = list.props as unknown as Readonly<Record<YardName, PropFacts>>;
export const openYard = opener(YARD, binUrl, pageUrl);
