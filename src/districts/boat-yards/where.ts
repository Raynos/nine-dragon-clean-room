// Where the large things of the boat builders' bank stand. City metres.
import { STREET } from '../riverside/where';

/** the paving, level with the quay's */ export const Y = STREET + .03;
/** the slip: from the yard's edge down into the river, z its middle */ export const SLIP = { x: -54.9, to: -46.6, z: -151.6, half: 2.3, low: 60.4 } as const;
/** the boat in frame at its head: its middle, and its keel's length */ export const BOAT = { x: -61.4, z: SLIP.z, long: 10.6, half: 1.85 } as const;
/** the city's third bridge, bare and with both ends in the air: its deck from x to x, and the steps up to it */ export const BRIDGE = { z: -160, west: -56, east: -36.5, deck: 67.8, half: 2, steps: 22, run: .3, wide: 1.3 } as const;
/** the crane under the dam: its middle, the half of its core and of the steps round it, and how many flights of `N` risers */ export const CRANE = { x: -60.6, z: -199.4, core: 1.3, out: 2.55, flights: 6, risers: 10, rise: .22 } as const;
export const TOP = Y + CRANE.flights * CRANE.risers * CRANE.rise;
