// Where the ninth mission lies in the city. The street, its gate and the stair behind it are the city's own (src/districts/riverside-street); its beats speak the gate's metres, and
// an `AtDoor` turns them into the city's. Two places lie behind a door and stand in the open air, where nothing else is: the shaft of the burial stair, and Lady Sung's room.
import type { Vec } from '../../core/hook';
import { card as temple } from '../../districts/temple-street/card';
import { GATE, LONG, ROAD, on } from '../../districts/riverside-street/where';
import { Doorway } from '../m3/where';

const RAD = Math.PI / 180;
/** the winding gate: x along its wall, +z out to the street's end over the river, -z down the public stair */
export const GATE_AT = new Doorway({ x: GATE.at[0], y: ROAD, z: GATE.at[1] }, GATE.turn * RAD);
const RAIL_L = -3;
/** the rail at the river end of her terrace: he comes from +z, and looks out over it to -z */
export const RAIL_AT = ((): Doorway => { const [x, z] = on(LONG - 0.08, RAIL_L); return new Doorway({ x, y: ROAD, z }, 249.5 * RAD); })();
/** her room, and the shaft the sledge goes down: free on every side (measured on the city's own pieces, 23 December) */
export const ROOM_AT = new Doorway({ x: -80, y: 120, z: -26 }), ROCK_AT = new Doorway({ x: -158, y: 127, z: -20 });
/** a place of her street, along it and across, as it is seen from the gate */
export const fromGate = (l: number, w: number): Vec => { const [x, z] = on(l, w); return GATE_AT.from({ x, y: ROAD, z }); };
/** and one at the rail, as it is seen from the gate; and how far a turn at the rail is off one at the gate */
export const railFromGate = (x: number, z: number): Vec => GATE_AT.from(RAIL_AT.to(x, 0, z)), RAIL_TURN = RAIL_AT.out - GATE_AT.out;
/** before the burial door in Temple Street: from there he goes down */
export const BURIAL_AT = temple.spots.burial!;
