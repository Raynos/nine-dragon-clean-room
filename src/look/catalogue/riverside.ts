// Riverside's set: what lies on the open river, on its bank and on the quay. The first fifteen are our own (tools/look/catalogue/river.py); the bollard,
// crates, basket, shelf, crane, gangway and pump are out of the art catalogue. The small boats of the market are in `drowned-market`.
//
//   const props = await openRiverside(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'river-ferry'));
//   things.push(props.mesh(g));
//
// Boats look to +x. Origin: the middle of the bounds, at the lowest point; what floats lies DRAUGHT deep in the water, so it goes to the water's height
// less that. `river-ferry` is a deck of 6 by 2.4 m at y .52, its middle at x .70 (the sweep sticks out behind); its lamp hangs at FERRY_LAMP.
// `house-boat`: floor at y .53, its roof from x -1.2 to 2.2, open at both ends. `fish-pen` is 3.6 m square inside its walkway, the walkway's top at y .98.
// `row-boat-up` lies keel up on two logs and may stand half in water, as may `broken-pen` and `driftwood`.
// `flood-door` slides in `flood-frame` at DOOR_Z of the frame, straight down from its beam at 6.8; the leaf is 3 m wide and 3 high.
// `oar-pair` leans on a wall behind it. `forge-coals` glow, at COALS from the origin of `plank-forge`; they give no light.
// The boats have the paints own and dark, the rowing boat green too; bundles and bags own and dark.
import { opener, type PropFacts } from './catalogue';
import binUrl from './riverside.bin?url';
import list from './riverside.json';
import pageUrl from './riverside.ktx2?url';

export type RiversideName = keyof typeof list.props;
export const RIVERSIDE = list.props as unknown as Readonly<Record<RiversideName, PropFacts>>;
export const openRiverside = opener(RIVERSIDE, binUrl, pageUrl);
/** m that each lies in the water */
export const DRAUGHT = { 'river-ferry': 0.18, 'house-boat': 0.26, 'row-boat': 0.12, 'fish-pen': 0.77 } as const;
export const FERRY_LAMP = [3.25, 2.4, -0.68] as const, DOOR_Z = 0.165, COALS = [-0.385, 0.276, 0.005] as const;
