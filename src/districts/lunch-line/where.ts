// The lunch line, in city metres: the yard between the four tall houses under Gold Street and the north road, where the kitchens' lunch goes by in tins on a rope, driven by a wheel that turns in the
// kitchens' washing-up water. The ground, the houses and the road are the city's own. (Every player loads the card, so nothing heavy here.)
type XZ = readonly [x: number, z: number];
/** a hair over the city's ground, which is 250 */ export const Y = 250.12;
/** the rope: its x, from the packing shed in the south to the other in the north, how high its lower strand runs, how fast (m/s), and m from tin to tin */ export const LINE = { x: -119.4, from: -88, to: -143, up: 4.5, pace: .7, every: 56 / 24 } as const;
/** the sheds at its two ends: half as wide, half as deep, how high */ export const SHED = { hx: 1.25, hz: 1.2, high: 6.3 } as const;
/** the wheel: its middle, how high its axle lies, its radius, half as wide; seconds for one turn */ export const WHEEL = { x: -112.2, z: -112, up: 3.95, r: 3.3, half: .55, turn: 9 } as const;
/** the basin under it: half as wide and as long, how high its rim is */ export const BASIN = { hx: 1.15, hz: 3.8, high: .5 } as const;
/** the wooden channel that brings the water: from the tank to over the wheel, and where its legs stand */ export const FLUME = { from: -93, to: -111.3, up: 7.45, legs: [-97.4, -102, -106.6] } as const, TANK = { z: -94.4, half: 1.1 } as const;
/** the long tables: x, z of their middles; half as long */ export const TABLES: readonly XZ[] = [[-116, -98.4], [-116, -122], [-115.8, -129.4]], TABLE = { long: 2.5, half: .38, bench: .78 } as const;
/** the houses' fronts, from the south to the north: x, from z to z */ export const FRONTS = [[-126.1, -84.6, -91.4], [-124.7, -91.4, -98.9], [-123.1, -101.3, -116.3], [-122.1, -116.3, -129.1], [-121.2, -137.7, -147]] as const;
/** the yard's edge at the road, from the south to the north */ export const EDGE: readonly XZ[] = [[-121.2, -80], [-114.8, -86.2], [-109.2, -92.2], [-106, -98.5], [-104.9, -105.8], [-104.6, -112.8], [-105.9, -119.8], [-110.3, -128], [-114.1, -137.2], [-115.1, -147]];
/** the two openings in the north road's low wall, as z from and to on its rock side */ export const OPEN = [[-99.6, -103.6], [-131.6, -135.4]] as const;
/** in from the road by one opening, along the rope, and out by the other */ export const WAY: readonly XZ[] = [[-102.4, -101.6], [-107.4, -101.7], [-113.6, -103.6], [-117.6, -105.4], [-117.6, -114], [-117.8, -124], [-117.7, -133.4], [-112.6, -133.8], [-108.4, -133.6]];
export const SOUTH: readonly XZ[] = [[-117.8, -105.4], [-117.8, -92], [-116.4, -90]], NORTH: readonly XZ[] = [[-117.7, -133.4], [-117.4, -141]];
