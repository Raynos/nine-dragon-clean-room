// Whoever loses to somebody of the main quest: does he stand before him again within 20 s, at the same step, and is it a little kinder? One loss on purpose in each fight whose own walk doesn't ask it
// (those that do: `beaten` in the-rent, nine-oclock, six-hundred-and-eleven, the-burying, goodnight, the-gate, the-count, nobody-believes-a-screen, left-arm, supper, the-cut, the-last-day, both-hands).
import { mission } from '../zone/mission-kit.mjs';
export const save = 'night-market', url = '?city=city&stories=all', opens = ['kite-roofs', 'steel-door', 'first-station', 'first-station-wheels'];
/* (mission 6 has none: a race on the bars, an exchange on the step that has lives of its own, and a roof on which she never comes after him) */
const MARKET = [8.2, 226.03, 89];
/** the fight, its step and its beat, and where he stands as the page opens */
const one = (id, name, step, beat, at, more = false) => { const M = mission({ id, hands: '', begins: { [name]: [step, beat, at] } }); return M.parts([M.beaten(name, 150), ...(more ? [[`${name}, twice more`, 200, async (w) => {
  const worth = () => w.p.evaluate(() => window.one.game.fight.kinder), all = [await worth()]; for (let i = 0; i < 2; i++) { await M.beaten()[2](w); all.push(await worth()); } w.check('each defeat makes it kinder, and the fourth go is the kindest', all.every((k, i) => k < (all[i - 1] ?? 1)), all.join(', '));
}]] : [])]); };
export default [
  ...one('m3', 'Kang', 'one-step', 'kang', [170.42, 192.8, 48.23]),
  ...one('m12', 'Captain Yip', 'past', 'yip', [-64.05, 7.25, -93.5]), ...one('m16', 'Siu', 'lift', 'siu', [175.7, 404.3, -155.4], true), ...one('m17', 'the footbridge', 'cells', 'footbridge', [229.8, 421.7, -120]), ...one('m17', 'Kwan', 'mok', 'hers', [238.1, 421.7, -64.1]), ...one('m19', 'the hired blades', 'streets', 'blades', MARKET),
];
