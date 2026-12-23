// Goodnight Bridge's set: its red lacquer furniture, one heap for all of it when it breaks, and what stands behind a stage; all our own
// (tools/look/catalogue/bridge.py).
//
//   const props = await openBridge(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'lacquer-chair'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - `lacquer-chair` .52 x .52 x 1.02 (its back at -z), `lacquer-table` 1.25 x .80 x .82, `lacquer-crate` .86 every way, `lacquer-chest` 1.02 x .60 x .62.
//   Balsa or oak, they look the same: that is the point. `lacquer-heap` is what any of them leaves behind, 1.4 m across.
// - `hill-flat`: painted canvas on laths, 2.6 m wide, 5.2 m high; the hills at +z, bare canvas and laths behind. It stands by itself.
// - `joiner-trestles` (1.84 m), `wig-heads` (1.04 m), `paint-pots`, `wind-machine` (its crank at +x), `net-bundle`, `stage-weights`.
import { opener, type PropFacts } from './catalogue';
import binUrl from './bridge.bin?url';
import list from './bridge.json';
import pageUrl from './bridge.ktx2?url';

export type BridgeName = keyof typeof list.props;
export const BRIDGE = list.props as unknown as Readonly<Record<BridgeName, PropFacts>>;
export const openBridge = opener(BRIDGE, binUrl, pageUrl);
