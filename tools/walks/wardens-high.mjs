// The heads of three more districts, found as in wardens.mjs by whoever follows the mark on his own feet: Chow behind Coffin Row's upper road, who comes after mission 7; Szeto on her
// gantry under Sparrow Town; and Yeung in the long gallery, whose lift one works by its handle.
import { follows, takes } from './wardens.mjs';
export const save = 'after-mission-6', as = { level: 16, coins: 300 };
export { sets } from './wardens.mjs';
export default [
  // (the save of the mission after hers: before that no map and no board knows of her)
  ['chow', 300, async (w) => { if (!await w.open('?city=city&stories=all&from=m8')) return; if (!await w.arrives('coffin-row/stop')) return; await w.wait(1500); await follows(w, 'chow', 'Chow'); }],
  ['szeto', 300, async (w) => { if (!await w.arrives('sparrow-town/stop')) return; await w.wait(1500); if (await takes(w, 'sparrow-town/board', 'szeto', 'Szeto')) await follows(w, 'szeto', 'Szeto'); }],
  ['yeung', 300, async (w) => { if (!await w.arrives('four-towers/stop')) return; await w.wait(1500); await follows(w, 'yeung', 'Yeung'); }],
];
