// Seven Doors, by keys and whole, once with each answer, on the last flight up to Red Door's terrace: the neighbour at her gap, six men behind six doors, the seventh carried up to
// Mr Fu's and hung; the goodnight through the door, or the ribbon; and who stands there when the page is opened again. By script: the save, where he begins, and the story taken back.
import { lastFlight, said } from '../last-flight.mjs';

export const save = 'after-mission-2', url = '?city=city&stories=all', as = { level: 4, coins: 100 };
const { now, until, hears, holds, uses, goes, answers, beats, comes, paid, UP } = lastFlight({ id: 'seven-doors', asks: 'bolt', camp: 'seven-doors-lenders', stands: [0, 0, -3] });
const plays = (key, what) => async (w) => {
  if (!(await comes(w))) return; let v = await until(w, (q) => q.shown.includes('gallery-neighbour'), 40); if (!w.check('she waits by her gap', v.shown.includes('gallery-neighbour'), said(v))) return; const was = v;
  if (!(await goes(w, 'up to the landing and to her', [...UP, [0.6, -4]])) || !(await uses(w, 'Talk'))) return; v = await hears(w, (q) => q.step === 'stair' && !q.talk); if (!w.check('she tells him who has her door', v.step === 'stair', said(v))) return;
  if (!(await beats(w, 'stair', [[-0.6, -2.4], [-1.32, -0.3], [-1.32, 1.4], [-1.32, 2.8], [-1.32, 3.8]]))) return;
  if (!(await goes(w, 'to the head of the flight', [[-1.32, -0.3], [-1.32, 3.6]])) || !(await uses(w, 'Lift'))) return; await goes(w, 'with the door to Mr Fu\'s', [[-1.2, 6.6], [1.6, 6.5]], 0.5); v = await until(w, (q) => q.step === 'fu', 6); if (!w.check('it stands beside his gap', v.step === 'fu', said(v))) return;
  if (!(await uses(w, 'Talk'))) return; v = await hears(w, (q) => q.step === 'hang' && !q.talk); if (!w.check('his daughter says why the bolt is outside', v.step === 'hang', said(v))) return;
  v = await until(w, (q) => q.holds === 'Hang the door', 6); w.check('he can hang it', v.holds === 'Hang the door', said(v)); await holds(w, 'KeyE', 3.6); v = await hears(w, (q) => q.asks, 40); if (!w.check('she asks him: with the bolt, or without', v.asks, said(v)) || !(await answers(w, key, what))) return;
  if (what === 'bolted') { v = await hears(w, (q) => q.done, 60); w.check('she says goodnight through the door, and it is over', v.done, said(v)); }
  else { v = await hears(w, (q) => q.holds === 'Hold still', 40); if (!w.check('he is to hold still', v.holds === 'Hold still', said(v))) return; await holds(w, 'KeyE', 3.6); v = await hears(w, (q) => q.done, 40); w.check('the ribbon is tied, and it is over', v.done, said(v)); }
  await paid(w, was, 'steel-shoulder-plate'); if (!(await w.again('a week later'))) return; await w.wait(6000); v = await now(w);
  w.check(what === 'open' ? 'the two are at their open door' : 'nobody stands there: the door is bolted', what === 'open' ? v.shown.includes('mr-fu') && v.shown.includes('miss-fu') : !v.shown.includes('mr-fu'), said(v)); w.say('   he hears:', (await w.words(3000)).slice(-160));
  await goes(w, 'and the way down is free', [[-1.32, 6], [-1.32, -0.8], [0, -2.4], [1.32, -0.4], [1.32, 4.8]]);
};
export default [['bolted', 420, plays('Digit1', 'bolted')], ['open', 420, plays('Digit2', 'open')]];
