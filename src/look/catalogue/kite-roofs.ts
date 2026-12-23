// The Kite Roofs' set: finished kites, the maker's bench and stall, reels, wind toys, the gang's toll table, and the foot and gauges of a wind engine.
// The first thirteen are our own (tools/look/catalogue/kites.py); bench, stall, spool rack, bundle, paper line, wind sock and dragon are out of the art
// catalogue.
//
//   const props = await openKiteRoofs(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'kite-rack'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - Kites, 1 to 1.3 m wide, seen from both sides, to fly, to hang or to lean: `kite-swallow`, `kite-hawk`, `kite-butterfly`, `kite-goldfish`, `kite-bat`,
//   `kite-eight`, and `dragon-kite` (2.9 m with its tail). Butterfly, bat and eight have tails, so their origin is at the tails' end.
// - The craft: `kite-bench` (1.6 m), `kite-rack` (2.4 m, five kites), `line-reel` (1.27 m high), `kite-stall` (2.7 m: too wide for a small roof),
//   `spool-rack`, `splits-bundle`, `paper-line`.
// - Wind: `wind-sock`; `whirl-pole` carries a `whirl-wheel` at each of WHIRLS: turn it about z through its middle.
// - `toll-table` (1.3 m) with cash box, coins and tea; `engine-foot` (1.5 m square) goes over the foot of a leg .8 m thick; `gauge-stand` beside it.
import { opener, type PropFacts } from './catalogue';
import binUrl from './kite-roofs.bin?url';
import list from './kite-roofs.json';
import pageUrl from './kite-roofs.ktx2?url';

export type KiteRoofsName = keyof typeof list.props;
export const KITE_ROOFS = list.props as unknown as Readonly<Record<KiteRoofsName, PropFacts>>;
export const openKiteRoofs = opener(KITE_ROOFS, binUrl, pageUrl);
/** m, the foot of a `whirl-wheel` from the foot of `whirl-pole`, and the height of its axle over that foot */
export const WHIRLS = [[0, 1.24, 0.11], [0, 1.81, 0.11]] as const, WHIRL_AXLE = 0.31;
