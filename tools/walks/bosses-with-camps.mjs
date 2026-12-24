// Two bosses of the city whose camps help whoever has beaten them (story/crews.json), fought with every camp still standing, so without any of that help: the lowest, Mrs Yiu, and the highest,
// Yeung. By real keys and the slow hand of by-a-slow-hand.mjs, at the boss's own upper level, up to three goes each. Whoever fails three times gets no more help than the camps give: then the
// boss is too hard.
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 7, coins: 300 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
const none = (w) => w.p.evaluate(() => window.one.visit.won.camps.length);
const alone = (stop, level, fights) => async (w) => { if (!(await w.arrives(stop))) return; const n = await none(w); w.check('none of the camps is beaten', n === 0, `${n}`); await whole(w, level); await fights(w); };
export default [
  // (whatever is asked for, the first part is always played)
  ['in', 60, async (w) => { await w.arrives('the-well/stop'); }],
  ['yiu', 620, alone('the-well/stop', 7, bout('Mrs Yiu', 'yiu', 'the-well/stop'))],
  ['yeung', 620, alone('four-towers/stop', 18, bout('Yeung', 'yeung', 'four-towers/stop'))],
];
