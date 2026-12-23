// Mission 18, Quiet, by keys from the front door to the black tower. It is still shut in the game; the walk opens it.
import { opens, part } from '../zone/by-hands.mjs';

const WHO = 'tests/one/m18-hands.ts';
export const url = '?m=18', brings = [WHO];
export default [opens(18), part(18, WHO, 'door', 'loud', 150), part(18, WHO, 'loud', 'softly', 120), part(18, WHO, 'softly', 'knock', 300), part(18, WHO, 'knock', 'end', 220)];
