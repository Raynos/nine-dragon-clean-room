// Twenty leaps off high edges, 28 m deep to very deep: ten while The Rent waits for him at the footbridge (its 6:10 already rolls, and once killed whoever was in the air 12 m under its
// roofs), ten with nothing on. Each time his umbrella has to open and he comes down alive (leaps-down.mjs says how that is looked at). What is played as a beat has its own rule for falls.
import { leaps } from './leaps-down.mjs';
export const opens = ['goodnight-bridge'];
const STEP = [['the footbridge, to the north-west', 187, 285, -5.6, 174, -16], ['a roof by the bridge at 289', 200, 289.4, -3.6, 190.1, -13.5], ['a roof at 292', 198.3, 292.2, 7.7, 208.2, 17.6], ['a ledge at 283', 182.1, 283.2, -22, 172.2, -31.9], ['a ledge at 285', 192.7, 285.4, 17.7, 202.6, 27.5],
  ['a roof at 296', 187, 296.4, -25.6, 187, -39.6], ['a roof at 295', 179, 294.7, -33.5, 179, -19.5], ['Goodnight Bridge\'s square, to the east', 173, 337.75, -60.2, 186, -60.6], ['over Red Door at 195, far under the train', 182.6, 195.4, 35.9, 196.6, 35.9], ['the footbridge, where he died', 187, 285, -3.6, 182.7, 9.5]];
const FREE = [['Red Door\'s edge at 192', 167.3, 192, 60.4, 157.4, 70.3], ['Red Door\'s edge, to the south', 176.6, 191.5, 68.9, 176.6, 82.9], ['Goodnight Bridge at 338', -54.7, 337.8, -70.7, -64.6, -80.6], ['a roof on it at 344', -68.9, 344.3, -69.3, -78.7, -79.2], ['a roof at its western end', -80.4, 344.3, -54.8, -80.4, -40.8],
  ['Goodnight Bridge, to its north side', -23.5, 345.3, -70.1, -23.5, -84.1], ['the lookout\'s end, to the gorge', -8.9, 249.1, 76.4, -20, 60], ['the street at 250, to the gorge', -125, 250, -34.5, -118, -28], ['the landing at 393', -178.4, 393.8, -164.6, -171, -164.6], ['the street at 450, to the gorge', -210.6, 450, -183, -202, -183]];
const now = (w) => w.p.evaluate(() => { const o = window.one; return { step: o.visit.quests.step('m2')?.id ?? null, rolls: typeof o.game.moves === 'function', roams: o.game.hero.roams }; });
export default [
  ['in a step', 900, async (w) => {
    if (!(await w.arrives('station-road/stop'))) return;
    await w.p.evaluate(() => { const { quests: q } = window.one.visit, all = q.book.get('m2').steps.map((x) => x.id); if (!q.done('m1')) q.save.over.push({ id: 'm1', how: 'done' }); delete q.save.on.m1; q.save.over = q.save.over.filter((x) => x.id !== 'm2'); q.save.past.m2 = all.slice(0, all.indexOf('train')); q.save.on.m2 = 'train'; });
    for (const row of STEP) { await w.put([187, 285.05, -5.6], w.SOUTH, 1500); let v = await now(w); for (let i = 0; i < 60 && !v.rolls; i++) { await w.wait(500); v = await now(w); } if (!w.check(`${row[0]}: the step is on, the train rolls, and he is free`, v.step === 'train' && v.rolls && v.roams, JSON.stringify(v))) return; await leaps(w, row); }
  }],
  ['free', 900, async (w) => { if (!(await w.arrives('red-door/stop'))) return; await w.p.evaluate(() => { const { quests: q } = window.one.visit; delete q.save.on.m2; }); await w.wait(1500); for (const row of FREE) await leaps(w, row); }],
];
