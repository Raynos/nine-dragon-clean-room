// W21, the washers' lift: an open cage on a cable that goes up slantwise over the gorge, from the railing of Station Road to the south end of the Kite Roofs' street, 145 m higher. Measured on the
// city: this is the one line on which nothing stands in its way. City metres.
export const LOW = 250.12, HIGH = 395.1;
/** the middle of the cage's floor at its two stops */ export const FOOT = { x: 180.1, y: LOW, z: 38.4 } as const, HEAD = { x: 170, y: HIGH, z: -83.6 } as const;
/** the cage: half its width, its height, and how high over its floor the cable runs. m/s with him in it, and empty */
export const CAGE = { half: 1.6, high: 2.7, cable: 3.5, pace: 6.5, empty: 14 } as const;
/** the opening in the road's railing (z of its middle, half its width), and the boards from there to the cage */
export const OPENING = [38.21, .9] as const, SILL = { x0: 181.74, x1: 185, z0: 37.3, z1: 39.15 } as const;
/** the terrace at the upper end, hung before the street: from the street's end to the drop; and from x to x the street's end, open to it */
export const TERRACE = { x0: 163, x1: 186, z0: -98.25, z1: -85.24 } as const, STREET_END = [174.75, 182.2] as const;
/** m that its gate stands from the middle of the cage */ export const GATE = 1.78;
