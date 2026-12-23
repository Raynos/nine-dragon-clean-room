// Temple Street's set: what is made there, and what is burnt. Incense coils and the coil maker's bench, paper offerings, the gold beater's block, the coffin
// joiner's shop, candles, ash and the burner, the wall of small stone doors without names. The first thirty-four are our own
// (tools/look/catalogue/temple.py); the joiner's things, the altars, the bronze vessel and the flowers in paper are out of the art catalogue.
//
//   const props = await openTempleStreet(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'coil-bench'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot, front to +z. From their top hang the coils, `paper-robe` and both paper lanterns; `stone-doors` has its back on the wall.
// Coils: `coil-small` is .42 across and .6 high, fine enough for the hand; `coil-large` 1.1 and 1.6, plain. The two `-far` ones are open cones of 38
// triangles in the size of the large ones, to hang by the hundred: seen from below too. TIPS says where each one glows; `coil-tip` and
// `coil-tip-small` are the ember, lying along x. `candle-flames` belongs to `candle-rack`, at FLAMES from its origin, turned as it is.
// `coffin` is dark plum with gold; { paint: 'plain' } is bare wood. In the mouth of `paper-burner` a fire can lie at [0, .5, .03].
// Offerings have no far form worth its name when they are all frame: put them near only.
import { opener, type PropFacts } from './catalogue';
import binUrl from './temple-street.bin?url';
import list from './temple-street.json';
import pageUrl from './temple-street.ktx2?url';

export type TempleStreetName = keyof typeof list.props;
export const TEMPLE_STREET = list.props as unknown as Readonly<Record<TempleStreetName, PropFacts>>;
export const openTempleStreet = opener(TEMPLE_STREET, binUrl, pageUrl);
/** where the burning end of a coil is, from the point it hangs from */
export const TIPS = { 'coil-small': [.206, -.603, .004], 'coil-small-half': [.031, -.47, -.146], 'coil-large': [.538, -1.606, .015], 'coil-large-half': [-.273, -1.204, .281] } as const;
export const FLAMES = [.004, .67, 0] as const;
