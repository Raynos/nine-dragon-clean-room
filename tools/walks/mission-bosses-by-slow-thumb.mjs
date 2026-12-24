// mission-bosses-by-thumb.mjs with the slower hand: 0.38 s, off by 0.1 s, one sign in three missed (HANDS.slow). This is the player a boss has to be beaten by within three goes. The parts have the same names.
import { HANDS } from '../zone/by-keys.mjs';
import { THUMB } from './bosses-by-thumb.mjs';
import * as walk from './mission-bosses-by-thumb.mjs';
Object.assign(THUMB, HANDS.slow);
export const { save, url, opens, brings, touch, size } = walk;
export default walk.default;
