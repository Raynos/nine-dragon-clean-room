// The Odds with the other answer, by keys: he puts no coin in Miss Chau's tin and walks away. She wipes the place, it is Friday, he comes back to her counter, and
// the six come all the same. The first answer, one coin on himself, is played by the-odds.mjs.
import { by, COUNTER, goes, hears, night, press, story } from './the-odds.mjs';
export { as, save, url } from './the-odds.mjs';

export default [
  ['talk', 150, async (w) => { if (!(await w.arrives('station-road/travel'))) return; await w.put(COUNTER, w.WEST); if (!(await press(w, 'Talk'))) return; const s = await hears(w); w.check('she tells what is in the cupboard', s.step === 'coin', JSON.stringify(s)); }],
  ['away', 150, async (w) => {
    const was = await story(w); await w.put(COUNTER, w.WEST); await w.wait(800); if (!(await goes(w, 'away from the counter, to the road', [186, 250.2, 19.5], 3))) return;
    const v = await w.until(async () => (await story(w)).bet === 'none', 6), s = await story(w); w.check('he has put nothing in, and keeps his coins', s.bet === 'none' && s.coins === was.coins, `${was.coins} to ${s.coins}, ${w.text(v)}`);
    await w.wait(8000); const f = await story(w); w.check('it is Friday, and the log sends him back to her', f.step === 'friday' && !f.line, JSON.stringify(f));
    await by(w, [[184.5, 20], [186.4, 20.6], [187.7, 20.84], [188.7, 20.05], [189.6, 19.9], [202.4, 20.9], [202.4, 18.6], [202.2, 15.6]]); let t = await story(w); if (!t.line) await press(w, 'Talk'); t = await hears(w); w.check('she says who comes', t.step === 'night' && t.said.length > 0, JSON.stringify(t));
  }],
  ['night', 260, (w) => night(w)],
  ['again', 120, async (w) => { await w.put(COUNTER, w.WEST, 5000); await w.again('at the counter'); const s = await story(w); w.check('it still rests, and no coin of his is in the tin', s.step === 'settle' && s.bet === 'none', JSON.stringify(s)); }],
];
