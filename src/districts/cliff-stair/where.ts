// Where the public stair up the cliff begins and ends, for its own files and for both its neighbours. City metres.

const TURN = -138.584 * Math.PI / 180;
/** the paving at its foot, and the ledge under the Hanging Village at its head */ export const LOW = 250, TOP = 325;
/** the foot of its first flight, looking out into Kitchen Line's northern end */ export const FOOT = { x: -163.5, y: LOW + .12, z: -50.55, facing: TURN + Math.PI, wide: 2.6 } as const;
/** the head of the village's own second flight, up from the yards on to its lowest landing, looking out into the village */ export const YARDS = { x: -175.31, y: 331.25, z: -156.62, facing: 0, wide: 1.3 } as const;
