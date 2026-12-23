// Where the stair to Red Door begins and ends: what its card needs, which every player loads at the start. (plan.ts brings the whole stair with it.)
export const Y = 192, TOP = 250;
export const GATE = { x: 156.97, z: -5.88, facing: Math.PI - 2.6, wide: 8 } as const;
/** the train line's pier on the ledge, which is drawn here: half its foot's width, half its column's, and their tops */ export const PIER = { x: 146, z: -8.3, foot: 3.615, footTop: 194, leg: 2.065, top: 209.35 } as const;
/** the gap in the road's railing: its middle, facing out of the road, and how wide */ export const ROAD = { x: 133.8, z: -50.8, facing: -.154, wide: 4 } as const;
