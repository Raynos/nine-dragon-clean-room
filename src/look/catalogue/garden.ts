// The Cloud Gardens' set: gardeners' tools, their tea, and what stands in pots and on stands, all our own (tools/look/catalogue/garden.py).
//
//   const props = await openGarden(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'tea-table', { dirt: 0.1 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z. The gardens are well kept: give each little `dirt`.
// - Leaning against what stands behind them, at -z: `shears-lean`, `twig-broom` (1.6 m), `rake-hoe`. `shears-lying` lies on grass or stone.
// - `garden-ladder` stands by itself on three legs, 2.4 m; `mower` is pushed towards -z; `watering-can` has its spout to +x; `pole-buckets` is 1.6 m wide;
//   `clippings-basket` is full of cut hedge.
// - `tea-table` (.9 m, with pot and four cups) and `drum-stool` (.48 m high) go together; `bird-stand` (1.8 m) has a bird in its cage.
// - `tray-pine` (.74 m) goes on a table or a wall; `tray-stand` (1.8 m, 3,600 triangles close by) carries three small ones; `incense-burner`, `peony-pot`.
// - On a wall: `coat-pegs`; its foot is the coat's hem, so hang it about 1.1 m up.
import { opener, type PropFacts } from './catalogue';
import binUrl from './garden.bin?url';
import list from './garden.json';
import pageUrl from './garden.ktx2?url';

export type GardenName = keyof typeof list.props;
export const GARDEN = list.props as unknown as Readonly<Record<GardenName, PropFacts>>;
export const openGarden = opener(GARDEN, binUrl, pageUrl);
