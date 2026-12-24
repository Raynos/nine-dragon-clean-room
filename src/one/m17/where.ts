// Where the seventeenth mission lies in the city. The hall and the gardens are the city's own and speak its metres; two places are behind something and stand in the open air, where
// nothing else is: the ledge in the cloud, 36 m under the red bridge, and the cells, over the garden (free air found on the city's own pieces, 3 m and more on every side).
import type { Vec } from '../../core/hook';
import { SPAN } from '../../districts/kite-roofs/ridge';
import { A, OUT } from '../../districts/four-towers/plan';
import { Doorway } from '../m3/where';
import { along, LONG, ON } from './way';

export const CITY = new Doorway(), LEDGE_AT = new Doorway({ x: 188.1, y: 376, z: -120.2 }), CELLS_AT = new Doorway({ x: 228.3, y: 434, z: -114.8 });
/** where mission 16 left him, at the foot of the footbridge, under the towers: from there he goes up into the cloud */
export const FOOT: Vec = { ...SPAN.at(-1)! };
/** where a part of it is gone on with, by whoever left it or opened the page anew: the ballroom's door on the bridge, the end of the bridge, the iron door, the footbridge, the lawn */
export const BACK_AT = { ledge: FOOT, ballroom: { x: OUT.x + 1.6, y: A.ball + 0.05, z: (OUT.z0 + OUT.z1) / 2 }, garden: ON.table, cells: ON.door, bridge: ON.landing, lawn: along(LONG - 1.2).at } as const satisfies Record<string, Vec>;
