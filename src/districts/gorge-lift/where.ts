// W7, the dyers' lift: an open cage that goes straight down the outer edge of the Dyers' Hall, 147 m through the gorge, to a quay beside the river bank. Measured on the city, its rock too: on this line
// nothing stands in its way. City metres.

/** One word opens it: the card, the gap in the hall's western railing (../dyers-hall/plan.ts) and the gate in the river bank's fence (../river-bank/plan.ts). It stays shut until it is walked by keys */
export const STANDS: boolean = false;
export const Y = 64.02, LOW = Y + .02, HIGH = 211.02;
/** the middle of the cage's floor at its two stops */ export const FOOT = { x: -33.5, y: LOW, z: 108.7 } as const, HEAD = { x: -33.5, y: HIGH, z: 108.7 } as const;
/** the cage: half its width, its height, how high over its floor the cable holds it; m/s with him in it, and empty */ export const CAGE = { half: 1.6, high: 2.7, cable: 3.5, pace: 8, empty: 20 } as const;
/** m from the cage's middle to its landings' gates: above in the east, below in the west */ export const GATE = 1.78;
/** the opening in the hall's railing (z), and the boards from its edge to the cage */ export const GAP = [107.45, 109.95] as const, SILL = { x0: -31.84, x1: -30.1 } as const;
/** the quay: from z to z, its eastern houses, and the line its western ones stand in; how high the houses are */
export const QUAY = { z0: 92, z1: 128, east: -31.65, west: -40.6, top: 76.6 } as const;
/** the gate in the river bank's last fence: from there to there along it */ export const DOOR = [[-40.86, 104.1], [-40.76, 106.9]] as const;
