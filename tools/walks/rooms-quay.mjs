// The rooms of Riverside's quay while they are still shut: opened for this walk alone, and then what tools/walks/rooms-kit.mjs does in every district's rooms, there.
import kit, * as all from './rooms-kit.mjs';
const MINE = ['riverside'];
export const { save, as, url, size } = all;
export const reads = MINE.map((id) => [`src/districts/${id}/indoors.ts`, 'SHUT: boolean = true', 'SHUT: boolean = false']);
export default kit.filter(([id]) => MINE.includes(id));
