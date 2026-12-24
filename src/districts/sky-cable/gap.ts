// The two openings the sky cable needs: one in the rail at Engine Row's lip, one in the balustrade of the tea terraces' open place. A file of its own that imports nothing, for both districts ask here.
/** the cable car stands there for everybody */
export const STANDS = false;
/** in the lip's rail: its middle, the way the rail runs there, half its width */
export const LIP_GAP = { x: -224.285, z: -100.4, dx: -.1465, dz: .9892, half: 1.15 } as const;
/** in the round place's rim: which of its sides, and half its width */
export const RIM_GAP = { side: 13, half: 1.2 } as const;
