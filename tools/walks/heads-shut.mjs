// Szeto on her gantry (src/zone/open/szeto.ts), who stays shut until somebody has fought her on the page: for this walk alone she is there. By real keys, with the slow hand of
// by-a-slow-hand.mjs, up to three goes, at her own level.
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 15, coins: 300 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
export const sets = [['src/zone/open/szeto.ts', 'closed: true, ', '']];
export default [
  ['opens', 90, async (w) => { await w.arrives('sparrow-town/stop'); }],
  ['szeto', 620, async (w) => { await whole(w, 15); await bout('Szeto', 'szeto', 'sparrow-town/stop')(w); }],
];
