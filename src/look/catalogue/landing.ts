// What people leave on the landings of the long public stairs. All our own (tools/look/catalogue/landing.py) but the parcels, which come from the art branch.
// No writing, names or numbers on any of it. One draw for all of it.
//
//   const props = await openLanding(), g = new Green();
//   g.at([0, 1.05, 0], 0, () => props.put(g, 'wall-shrine'));
//   things.push(props.mesh(g));
//
// Hang on a wall at -z, their origin the foot of their back: `wall-shrine` .53 wide, .73 high, .33 deep, two small lamps in it that glow. `wall-tap` .81 x 1.12 x .41,
// stands on the floor. `letter-wall` 1.28 x .84 x .39 with its roof, `letter-row` .88 x .27 x .18. `wall-cage` .36 x .74 x .42, with a finch. `stair-washing`
// 1.93 x .96 x .34, `small-washing` .96 x .75 x .32: the origin is the lowest hem.
// Stand on the floor, origin the middle of the foot, front to +z: `mended-bench` 1.35 x .37, .44 high. `half-carried` 1.46 with its pole, .43 deep, .83 high.
// `left-trunk` .7 x .35, .53 high. `herb-tins` .94 x .31, .56 high. `kettle-stove` .48 across, .75 high, its coals glow. `twig-broom` leans back to -z.
// `parcel-stack` 1.06 x .57, .7 high.
import { opener, type PropFacts } from './catalogue';
import binUrl from './landing.bin?url';
import list from './landing.json';
import pageUrl from './landing.ktx2?url';

export type LandingName = keyof typeof list.props;
export const LANDING = list.props as unknown as Readonly<Record<LandingName, PropFacts>>;
export const openLanding = opener(LANDING, binUrl, pageUrl);
