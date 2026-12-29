// Where everything is on the last street under the tower, in the city's metres. A ledge 400 m up, 7 m wide: on its west side six houses of the city's, on its
// east side the gorge, and before the gorge six narrow fronts of ours, so that twelve doors face each other. The stair tower from below comes out between two of them.
export type V2 = readonly [x: number, z: number];
export const ROAD = 400.08;
/** the ledge's edge over the gorge, from north to south */
export const EDGE: readonly V2[] = [[-184.65, -199.3], [-184.45, -195.6], [-183.9, -188.6], [-183.25, -181.5], [-182.7, -174.5], [-182.42, -167.5], [-182.15, -159]];
/** its edge in the west where no house stands: beside the first house, and behind the last */
export const WEST: readonly (readonly [V2, V2])[] = [[[-191.25, -198.55], [-190.85, -194.4]], [[-188.7, -165.9], [-188.4, -159]]], /** behind the narrow fronts, beside the stair tower's topmost flight: past it lies a strip of the ledge a step wide, with nothing before the drop */ BEHIND: readonly [V2, V2] = [[-184.2, -186.4], [-182.5, -186.4]], /** and across its end in the north: the ledge goes on there, plain and without a rail */ NORTH: readonly [V2, V2] = [[-191.3, -198.95], [-184.6, -199.2]], SOUTH: readonly [V2, V2] = [[-188.4, -159], [-186.6, -159]];
/** South of the bench, almost three metres between the rails. Turn east at the tower for the strip to Wheel Makers. */
export const TURN = { west: SOUTH[1][0], east: -180.94, street: SOUTH[1][1], tower: -156.46, top: ROAD + .08 } as const;
export const RETURNS: readonly (readonly [V2, V2])[] = [
  [[TURN.east, TURN.street], [-183.65, TURN.street]],
  [[TURN.west, TURN.tower], [TURN.west, TURN.street]],
  [[TURN.east, TURN.street], [TURN.east, TURN.tower]],
];
const along = (line: readonly V2[], z: number): number => { const i = Math.max(1, line.findIndex((p) => p[1] >= z)), a = line[i - 1]!, b = line[i]!; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); };
/** the edge's x at that z */ export const edgeAt = (z: number): number => along(EDGE, z);
/** the six houses' fronts, which are the city's: [north, south, roof], and their x from the first to the last */
const FACE: readonly V2[] = [[-191.4, -194.36], [-191.0, -187], [-190.55, -182.4], [-190.18, -177.8], [-189.85, -173.1], [-189.5, -165.9]];
export const faceAt = (z: number): number => along(FACE, z);
export interface House { north: number; south: number; top: number; /** its door's z */ door: number }
const house = (north: number, south: number, high: number, door: number): House => ({ north, south, top: ROAD + high, door });
export const HOUSES: readonly House[] = [house(-194.3, -189.5, 6.4, -191.8), house(-189.5, -184.85, 9.4, -187), house(-184.85, -180.15, 6.4, -182.5), house(-180.15, -175.5, 9.4, -177.6), house(-175.5, -170.85, 9.4, -173.1), house(-170.85, -165.95, 6.4, -168.4)];
/** The six across the way: so deep, with the gorge right behind them. The next city may put houses there; then these go. Low, so that the lights below and the sky are seen over them */
export const DEEP = 1.05, FRONTS: readonly House[] = [house(-194, -189.55, 3.5, -191.8), house(-189.5, -184.9, 3.9, -187), house(-184.85, -180.6, 3.5, -182.5), house(-178, -175.35, 3.9, -176.7), house(-175.3, -170.75, 3.5, -173.1), house(-170.7, -166.3, 3.9, -168.4)];
/** a front's x at that z */ export const frontAt = (z: number): number => edgeAt(z) - .08 - DEEP;
/** where the stair tower comes out */
export const MOUTH = { x: -182.9, north: -180.6, south: -178 } as const;
/** Which two lamps hang on one wire: the door in the west and the one across from it, by their place in `HOUSES` and `FRONTS`. Today they only flicker, each for itself */
export const PAIRS: readonly (readonly [west: number, east: number])[] = [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5]];
/** the bench behind the last door, and which way one looks from it: over the gorge, to the start square far below */
export const BENCH = { x: -184.3, z: -161.6, turn: 40 } as const;
export const WAY: readonly V2[] = [[-188, -197.2], [-188.2, -191.7], [-187.7, -187], [-187.15, -181], [-186.7, -174], [-186.4, -168], [-186.2, -161.3]];
