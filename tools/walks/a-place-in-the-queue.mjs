// A Place in the Queue, by keys and whole, once with each answer: the girls and their father before the shut rice shop on Red Door's terrace, three hands with a boy who cheats, his six
// friends on the flight down with bag 41 on Tao's back, and who gets it. By script: the save, where he begins, and the story taken back for the second answer.
import { lastFlight, said } from '../last-flight.mjs';

export const save = 'after-mission-2', url = '?city=city&stories=all', as = { level: 5, coins: 100 };
const { now, until, hears, uses, goes, answers, beats, comes, paid, UP } = lastFlight({ id: 'a-place-in-the-queue', asks: 'bag', camp: 'card-room-backers', stands: [-1.32, 2.835, 6] });
const plays = (key, what) => async (w) => {
  if (!(await comes(w))) return; let v = await until(w, (q) => q.shown.includes('eldest-girl'), 40); if (!w.check('they sit before the rice shop', v.shown.includes('eldest-girl') && v.shown.includes('nam'), said(v))) return; const was = v;
  if (!(await goes(w, 'up both flights and along the terrace to them', [...UP, [-0.2, -1.5], [-1.32, -0.5], [-1.32, 4.6], [0, 6.8], [4.4, 6.6]])) || !(await uses(w, 'Talk'))) return; v = await hears(w, (q) => q.step === 'hands' && !q.talk); if (!w.check('the boy deals', v.step === 'hands', said(v))) return;
  // He listens to the foot under the table. In the last hand it stops, and then he takes the wrist
  if (!(await goes(w, 'to the free chair', [[5.5, 5.7]], 0.5)) || !(await uses(w, 'Sit down'))) return;
  await w.p.evaluate(() => { const g = window.one.game, was = g.sound; window.foot = 0; g.sound = function (id, at) { if (id === 'table_tap') window.foot = performance.now(); return was.call(this, id, at); }; }); await w.wait(1500);
  let gap = 0; for (let i = 0; i < 900 && (v = await now(w)).step === 'hands'; i++) { const quiet = await w.p.evaluate(() => performance.now() - window.foot); if (quiet > 900) { gap = quiet; await w.key('KeyE'); await w.wait(1500); } await w.wait(60); }
  if (!w.check('his foot stood still, and Tao has his wrist', v.step !== 'hands', `after ${Math.round(gap)} ms without a tap, ${said(v)}`)) return; v = await hears(w, (q) => q.step === 'stairs' && !q.talk); if (!w.check('the bag is on Tao\'s back, and the boy\'s friends stand on the flight', v.step === 'stairs', said(v))) return; v = await until(w, (q) => q.men > 0, 6); w.check('six of them', v.men === 6, said(v));
  if (!(await beats(w, 'stairs', [[4.4, 6.6], [0, 6.8], [-1.32, 5], [-1.32, 3], [-1.32, 1.4], [-1.32, -0.4], [-0.6, -1.6], [1, -2.6]]))) return;
  v = await hears(w, (q) => q.step === 'bag' && q.asks, 40); if (!w.check('they ask him whose it is', v.asks, said(v)) || !(await answers(w, key, what))) return; v = await hears(w, (q) => q.done, 40); w.check('it is over', v.done, said(v));
  await paid(w, was, 'marked-cards'); if (!(await w.again('a week later'))) return; v = await until(w, (q) => q.shown.includes('nam'), 20);
  w.check('both wait, one under the awning and one in the wet', ['nam', 'cheung', 'eldest-girl', 'second-girl', 'smallest-girl'].filter((x) => v.shown.includes(x)).length >= 4, said(v)); w.say('   he hears:', (await w.words(3000)).slice(-160));
  await goes(w, 'and the way down is free', [[0, -1.6], [1.32, -0.4], [1.32, 4.8]]);
};
export default [['cheung', 420, plays('Digit1', 'cheung')], ['nam', 420, plays('Digit2', 'nam')]];
