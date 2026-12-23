// Mission 13, Nobody Believes a Screen, by keys from the bronze doors to the way to the clinics. It is still shut in the game; the walk opens it.
import { opens, part } from '../zone/by-hands.mjs';

const WHO = 'tests/one/m12-hands.ts';
export const url = '?m=13', brings = [WHO];
export default [opens(13), part(13, WHO, 'fall', 'relay', 240), part(13, WHO, 'relay', 'lift', 260), part(13, WHO, 'lift', 'glide', 200), part(13, WHO, 'glide', 'end', 300)];
