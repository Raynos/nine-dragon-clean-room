// How the hall's light stands, for whoever turns it (mission 12) and whoever draws it (look.ts): 0 only the bulbs, 1 the station's own white light.
export const LIGHT = { white: 0 };
/** amber turns to white: how much more than the station's own measure the white lamps give here, and how much the bulbs keep beside them */
export const AMBER = { white: 2.6, keeps: 0.35 } as const;
