// The Hanging Village's set: what a village that lives on ropes needs. The rope maker's wheel, bench, coils and hemp; what hangs under the floors;
// what stands in the yards at the cliff's foot; what stands on the roofs across the gap; shrine, chair, cage and stove from the other sets.
// The first seventeen are our own (tools/look/catalogue/village.py), the dried fish too (fish.py); the rest is out of the art catalogue.
//
//   const props = await openHangingVillage(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'rope-wheel'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot, front to +z. From their top hang `rope-hank` (on a peg), `pulley-block` (its ring), `hand-winch` (the top of its two beams),
// `carry-basket` (its ring), `food-safe` (four irons) and `dried-fish-bar`; all of them are closed below. The rope of `hand-winch` ends at [.12, -.6, .1].
// The wheel's cords end at the front, z .3. `bamboo-bundle` lies along x; the handles of `wheelbarrow` look to -x.
// `rope-pegs` (1 x 1.4 m) goes on a wall, `rope-hank-tall` (1.7 m) hangs from a beam, `blown-wash` (5.5 m) has its line's two ends at its top, .71 over its foot,
// and blows to +x; those three are out of tools/look/catalogue/well.py.
// Far off, the flat forms have 50 to 310 triangles. Heavy ones near: street-shrine 5,400, kettle 3,600, cistern 2,500, bird-cage 2,500, cane-chair 2,100.
import { opener, type PropFacts } from './catalogue';
import binUrl from './hanging-village.bin?url';
import list from './hanging-village.json';
import pageUrl from './hanging-village.ktx2?url';

export type HangingVillageName = keyof typeof list.props;
export const HANGING_VILLAGE = list.props as unknown as Readonly<Record<HangingVillageName, PropFacts>>;
export const openHangingVillage = opener(HANGING_VILLAGE, binUrl, pageUrl);
