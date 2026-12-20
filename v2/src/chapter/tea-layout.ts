import { file, rank, type Piece } from './xiangqi';

// Both views use Foundry's 460 × 515 mm folding board and 49 mm spacing.
// The bottom edge faces Red. Each row of the face sheet holds seven men.
export const WIDTH=.46, LENGTH=.515, DIAMETER=.0402;
export const east = (at:number) => (file(at)-4)*.049;
export const south = (at:number) => (rank(at)-4.5)*.049;
export const FACES: Record<Piece, [number, number, string]> = {
  general:[0,0,'帥'], chariot:[3,0,'俥'], horse:[4,0,'傌'], cannon:[5,0,'炮'], soldier:[6,0,'兵'], black:[0,1,'將'],
};
