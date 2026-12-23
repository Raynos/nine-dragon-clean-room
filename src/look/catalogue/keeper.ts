// Engine Row's set: the tea stand, the keepers' harness, the sailmaker's bench and what a wind engine is mended with; all our own
// (tools/look/catalogue/keeper.py). No readable signs. One draw for all of it.
//
//   const props = await openKeeper(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'tea-stand', { dirt: 0.3 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z.
// - Tea and shop: `tea-stand` (2.5 x 1.2 m, 2.6 high, guests at +z), `kettle-stove` (.45 m, the lid tied down, coals glow), `jar-wall` (2.4 m wide, 2.2 high,
//   stands behind a counter), `lash-bench` (1.5 m, seat .5 high, a box lashed under it).
// - The keepers: `harness-rack` (1.6 m, four belts with lines and hooks), `spare-blade` (5.8 m on two trestles), `sail-bench` (2 m, with the sewing machine),
//   `grease-barrel` (1.3 m, rope beside it), `big-gear` (1.7 m, leans to -z on its own block), `tripod-hoist` (1.8 m across, 2.8 high),
//   `wind-gauge` (2.3 m high, its cups stand still).
// - `sail-line` (5.7 m wide, 1.15 high) hangs between two walls or posts; its cloths blow to +z.
import { opener, type PropFacts } from './catalogue';
import binUrl from './keeper.bin?url';
import list from './keeper.json';
import pageUrl from './keeper.ktx2?url';

export type KeeperName = keyof typeof list.props;
export const KEEPER = list.props as unknown as Readonly<Record<KeeperName, PropFacts>>;
export const openKeeper = opener(KEEPER, binUrl, pageUrl);
