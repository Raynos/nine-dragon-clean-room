// Tsui in her loft over Goodnight Bridge (src/zone/open/tsui.ts). By real keys, up to three goes at her with the slow hand of by-a-slow-hand.mjs. This one also reads: what hangs on her
// wall stands at the edge of the picture too, and two times in three he strikes with something that isn't there. (Who only ever cuts would show how hard she is for a man with his eyes shut.)
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 19, coins: 300 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
export const sets = [['src/zone/open/tsui.ts', 'closed: true, ', '']];
const CUT = 'KeyC', HEAVY = 'KeyV', READS = 0.67;
const strikes = async (p) => {
  if (Math.random() > READS) return CUT;
  const has = await p.evaluate(() => [...document.querySelectorAll('.tsui-cards.on li')].map((li) => li.dataset.word)), known = (w) => has.includes(w);
  // (three light ones in a row end in a thrust, which is another card)
  return known('Cut') && !known('Heavy blow') ? HEAVY : CUT;
};
export default [
  ['tsui', 620, async (w) => { if (!await w.arrives('goodnight-bridge/stop')) return; await whole(w, 19); await bout('Tsui', 'tsui', 'goodnight-bridge/stop', { strikes })(w); }],
];
