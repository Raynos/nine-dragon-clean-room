import { p, painted, plain } from '../../look/things/make';
import type { Finishes } from '../../zone/rooms/street/build';
import type { Skin } from '../../zone/rooms/street/walls';

export const ink = painted([.054, .101, .148], { wet: .48, grime: .34 });
export const slate = painted([.051, .115, .097], { grime: .19 });
export const brass = painted([.46, .243, .068], { wet: .36, grime: .56 });
export const red = painted([.47, .112, .067], { wet: .43 });
export const chalk = plain([.92, .836, .612]);
export const paper = plain([.784, .641, .412], { glow: .12 });
export const linen = plain([.976, .598, .204], { glow: .56 });
export const tile = p('tile-worn', [.51, .71, .83], { wet: .7, grime: .43 });
export const teak = p('wood-planks', [.99, .76, .51], { wet: .38, grime: .41 });
export const metal = p('metal-sheet', [.39, .51, .515], { wet: .69, grime: .48 });
export const ochre = p('plaster-teal', [1.08, .67, .29], { grime: .35 });
export const style: Skin & Finishes = {
  paving: teak, body: metal, rim: ink, trim: brass, rear: ochre, roof: ink, front: tile, lamp: [1, .69, .29], lampSide: -1,
};
