// Fung by thumb on an upright phone with the slower hand, one sign in three missed: she needs a save after the ending, so she is not among bosses-by-slow-thumb.mjs.
import { byFinger, UPRIGHT } from '../zone/by-finger.mjs';
import { HANDS } from '../zone/by-keys.mjs';
import { head, THUMB } from './bosses-by-thumb.mjs';
Object.assign(THUMB, HANDS.slow);
export const save = 'all-over', as = { level: 20, coins: 900 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'], touch = true, size = UPRIGHT;
export default byFinger([['opens', 90, async (w) => { await w.open(); }], head('Fung', 'fung', 'engine-row/stop', 20)]);
