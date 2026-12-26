// The way through all districts (all-districts.mjs) on an upright phone: the same pieces, and every press is a finger on the page. The page is a phone's there, so it holds only the districts next to him,
// as a phone does (src/zone/city/held-back.ts): a floor that isn't there is a fall in this log. The lens is turned by script, as the other thumb's drag would.
//   node tools/walk-there.mjs all-districts-touch main third
import { UPRIGHT, byFinger } from '../zone/by-finger.mjs';
import parts from './all-districts.mjs';
export const save = 'all-over', url = '', touch = true, size = UPRIGHT;
export default byFinger(parts, { gentle: true }).map(([name, secs, play]) => [name, secs * 1.5, play]);
