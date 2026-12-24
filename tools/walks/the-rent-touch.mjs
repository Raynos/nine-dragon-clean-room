// Mission 2, The Rent, on an upright phone: the parts of tools/walks/the-rent.mjs, each press a finger on the page (tools/zone/by-finger.mjs, tests/one/by-fingers.ts).
import { UPRIGHT, byFinger } from '../zone/by-finger.mjs';
import * as walk from './the-rent.mjs';
export const { save, url, brings } = walk, touch = true, size = UPRIGHT;
export default byFinger(walk.default);
