// Mission 12, The First Station, by keys from the bell to the foot of the cable. It is still shut in the game; the walk opens it.
import { opens, part } from '../zone/by-hands.mjs';

const WHO = 'tests/one/m12-hands.ts';
export const url = '?m=12', brings = [WHO];
export default [opens(12), part(12, WHO, 'knock', 'doors', 300), part(12, WHO, 'doors', 'c9', 260), part(12, WHO, 'c9', 'end', 300)];
