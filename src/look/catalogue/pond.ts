// The Cloud Gardens' azaleas, and what stands in and round a still pool; all our own (tools/look/catalogue/pond.py). Nothing shines. One draw for all of it.
//
//   const props = await openPond(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'azalea', { dirt: 0 }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the bounds, at the foot; front to +z. Put them all with little or no dirt.
// - `azalea` (.9 x .5 x .8 m, deep pink with some pale) and `azalea-small` (.5 x .35 m, pale with some deep pink); turn them, and no two look alike.
// - In the water, their foot at its surface: `lily-pads` (1.35 x 1.05 m, one flower open, one shut) and `lotus` (.7 x .75 m, three leaves and a bud).
// - `step-stone-a`, `-b`, `-c` (.45 to .6 m) are .2 high with a flat top; their sides are wet, so let them stand .1 out of the water.
// - `stone-basin` (.6 m, .47 high) is full of water, a ladle lies across it. `bamboo-fence` is 1.2 m long and .5 high; the next one stands 1.2 on.
import { opener, type PropFacts } from './catalogue';
import binUrl from './pond.bin?url';
import list from './pond.json';
import pageUrl from './pond.ktx2?url';

export type PondName = keyof typeof list.props;
export const POND = list.props as unknown as Readonly<Record<PondName, PropFacts>>;
export const openPond = opener(POND, binUrl, pageUrl);
