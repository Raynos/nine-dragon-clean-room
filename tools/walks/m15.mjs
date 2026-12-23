// Mission 15, Supper, by keys from the square to the last click. It is still shut in the game; the walk opens it.
import { opens, part } from '../zone/by-hands.mjs';

const WHO = 'tests/one/m15-hands.ts';
export const url = '?m=15', brings = [WHO];
export default [opens(15), part(15, WHO, 'square', 'under', 220), part(15, WHO, 'under', 'supper', 120), part(15, WHO, 'supper', 'out', 220), part(15, WHO, 'out', 'end', 60)];
