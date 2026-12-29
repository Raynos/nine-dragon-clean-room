// The sun catches the alabaster over the road. Behind the wall it finds
// the burnished panelling of the kitchen or a line of white linen.
import { p, painted, plain } from '../../look/things/make';
import type { Finishes } from '../../zone/rooms/street/build';
import type { Skin } from '../../zone/rooms/street/walls';

export const paving = p('paving-slabs', [.94, .88, .76], { wet: .54, grime: .43 });
export const china = plain([.85, .655, .374], { glow: .47, wet: .33 });
export const iron = p('metal-sheet', [.43, .51, .51], { wet: .64, grime: .57 });
export const bronze = painted([.28, .132, .047], { wet: .55, grime: .4 });
export const trim = painted([.077, .102, .089], { wet: .48, grime: .24 });
export const jade = p('metal-green', [.54, .83, .79], { wet: .6, grime: .46 });
export const chinaRed = p('tile-brown', [1.27, .85, .63], { wet: .68, grime: .44 });
export const blueTile = p('tile-worn', [.89, 1.12, 1.07], { wet: .71, grime: .52 });
export const verdigris = p('plaster-teal', [.94, 1.05, .93], { grime: .37 });
export const buff = p('wood-planks', [1.18, .99, .77], { wet: .31, grime: .26 });

export const supper: Skin & Finishes = {
  paving, body: iron, rim: bronze, trim: bronze, rear: buff, roof: iron, front: chinaRed, lamp: [1, .63, .38],
};
export const whites: Skin & Finishes = {
  paving: blueTile, body: verdigris, rim: jade, trim: trim, rear: verdigris, roof: jade, front: blueTile, lamp: [.82, .94, .85],
};
