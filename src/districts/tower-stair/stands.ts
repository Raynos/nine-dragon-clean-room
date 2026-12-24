// Is the stair between the market's square and the walk round the New Tower there for everybody? Both railings have a gap for it, so the two of them ask here; it is a file of its own so that
// nobody imports the stair itself for it. One word opens and shuts all of it.
export const STANDS = false;
/** the gap in the square's railing: x, and z from, to */ export const BELOW = { x: 60, z0: 75.7, z1: 81.6 } as const;
/** and in the letter walk's first slice, along its outer edge */ export const ABOVE = [-2.55, 1.05] as const;
