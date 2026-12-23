// Coffin Row's set: homes the size of a bed, to stack side by side and three high, and what one owns in 1.25 m. The first thirty-one are our own
// (tools/look/catalogue/bunks.py); the iron bunk, locker, basin and the rest are out of the art catalogue, some as they are in the set `home`.
//
//   const props = await openCoffinRow(), g = new Green();
//   g.at([0, .85, 0], 0, () => props.put(g, 'bed-home', { paint: 'ochre' }));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot, front to +z. A home is 1.25 wide, .85 high, 2.2 deep; its opening is at z 1.1, 1.18 by .755, its floor .05 up. All five
// have the paints own (jade), ochre, blue and grey. Curtains hang from their wire: at [0, .81, 1.08] of a home they close it; `bed-home-bare` is empty and
// meant to stand behind one. `bed-wall-far` is six fronts in one flat piece, 2.5 by 2.55, its back on the wall: for the cliff, 22 triangles.
// `bunk-lamp` hooks over a front frame, `lamp-cable` runs from end to end, 1.25 m; the bulb that glows is `bunk-lamp-bulb`, at BULB of either. It gives no light.
// Number plates have their back on the wall. `bunk-ladder` hooks on with its top looking to -z. `bunk-cupboard`: its right door stands open .13.
// `bed-iron` is one of Chow's pair: .46 long, standing on its grip; the hand holds at .06.
import { opener, type PropFacts } from './catalogue';
import binUrl from './coffin-row.bin?url';
import list from './coffin-row.json';
import pageUrl from './coffin-row.ktx2?url';

export type CoffinRowName = keyof typeof list.props;
export const COFFIN_ROW = list.props as unknown as Readonly<Record<CoffinRowName, PropFacts>>;
export const openCoffinRow = opener(COFFIN_ROW, binUrl, pageUrl);
/** where a bulb hangs from, seen from the origin of what carries it */
export const BULB = { 'bunk-lamp': [0, -.1, .05], 'lamp-cable': [0, -.08, 0] } as const;
