// Where the tenth mission lies in the city. Its beats speak their own metres (gate.ts: the gate on z 0, he comes from +z; room.ts: the fire at -z), and an `AtDoor` turns
// them into the city's. The fights themselves are the city's, so they ask here.
import type * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import { GATE, HALL, inHall } from '../../districts/foundry/hall';
import { Doorway } from '../m3/where';

const [x, y, z] = inHall(HALL.axis, 0);
/** the yard before the gate: the Foundry's hall, about the way of the pumps */
export const GATE_YARD = new Doorway({ x, y, z }, GATE.turn * Math.PI / 180);
/** Master Lo's room. Behind her small door the city is solid: so it stands in the open air, 30 m over the hall's roof, where nothing else is (tests/one/m10-street.test.ts) */
export const LO_ROOM = new Doorway({ x: -52.8, y: 95, z: 82.2 });
/** The scene of the whole city, for whatever is told in its metres. `game` may be the game as a place of the mission sees it: then its scene is a group in that one */
export const cityOf = (game: Pick<Game, 'scene'>): THREE.Scene => (game.scene.parent ?? game.scene) as THREE.Scene;
