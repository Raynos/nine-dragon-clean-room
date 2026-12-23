// Mission 14, Left Arm, by keys from the three counters to the walk past Ping. It is still shut in the game; the walk opens it.
import { opens, part } from '../zone/by-hands.mjs';

const WHO = 'tests/one/m14-hands.ts';
export const url = '?m=14', brings = [WHO];
export default [opens(14), part(14, WHO, 'counters', 'room', 200), part(14, WHO, 'room', 'round', 220), part(14, WHO, 'round', 'end', 240)];
