// Where the large things of the washers' bank stand. City metres.
import { STREET } from '../riverside/where';
import { topOf, type Tower } from '../boat-yards/turns';

/** the paving, level with the other bank's */ export const Y = STREET + .03;
/** the stone steps down into the river: the paving's edge there, z to z, how many, how deep and how high */ export const STEPS = { x: -37.5, z0: -186, z1: -178.4, n: 7, run: .55, rise: .24 } as const;
/** the landing stage over the water */ export const STAGE = { x0: -44.2, x1: -38.4, z0: -129.6, z1: -126.4 } as const;
/** the drying tower at the northern end */ export const TOWER: Tower = { x: -30.2, z: -202.2, y: Y, core: 1.3, out: 2.55, flights: 5, risers: 10, rise: .22 };
export const TOP = topOf(TOWER);
/** the cords the sheets hang on: from pole to pole, x, z to x, z */ export const CORDS = [[-28.6, -198.4, -28.6, -190.8], [-31.2, -198, -31.2, -190.4], [-27.4, -177.6, -27.4, -173.4], [-34.6, -152.4, -31.2, -155.4]] as const;
/** the three coppers in which the washing boils */ export const COPPERS = [[-31.2, -177.7], [-31.2, -175.9], [-31.2, -174.1]] as const;
