// The Hanging Village's great wheel: hung out over the gorge from the cliff's lip, 67 m over the village's first row, and a basket on its rope that goes up and down between the two. Measured on the
// city: on this line nothing stands in the basket's way. City metres.
export const LOW = 333.47, HIGH = 400.11;
/** One word opens it: the card, the gap in the rail at the first row's end (../hanging-village/way.ts), and the wheel, which one sees from afar. It stays shut until it is walked by keys */
export const STANDS: boolean = false;
/** the middle of the basket's floor at its two stops */ export const FOOT = { x: -174.3, y: LOW, z: -91 } as const, HEAD = { x: -174.3, y: HIGH + .02, z: -91 } as const;
/** the basket: half its width, its height, and how high over its floor the rope holds it. m/s with him in it, and empty */ export const CAGE = { half: 1.3, high: 2.6, rope: 3.5, pace: 5.5, empty: 16 } as const;
/** m that a landing's gate stands from the middle of the basket */ export const GATE = 1.46;
/** the wheel's radius and its axle: the rope comes off its western side */ export const WHEEL = { r: 5.2, x: FOOT.x + 5.3, y: 407, z: FOOT.z } as const;
/** the planks before it, over the lip and out to the basket; the city's own terrace goes on west of them */ export const DECK = { x0: -190.6, x1: -175.64, z0: -95.4, z1: -86.6 } as const;
/** the end of the village's first row: the front edge of its planks there, and from z to z the way out to the basket */ export const ROW_END = { x: -176.24, z0: -92.2, z1: -89.8 } as const;
/** the drum the rope is wound on, its middle */ export const DRUM = { x: -187.4, y: HIGH + 1.15, z: -91, r: .55 } as const;
/** s that the basket waits at a landing where nobody stands before it goes by itself, with a load */ export const WAITS = 40;
