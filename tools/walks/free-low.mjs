// Side stories from a new game, without the main quest (tools/zone/free-kit.mjs), levels 1 and 2: The Long Hour whole, and The Man in the Tank, The Odds and
// The Windows Still Dark as far as they go before a mission has to be done.
import { free } from '../zone/free-kit.mjs';
import clock from './the-long-hour.mjs';
import windows from './rail-by-keys.mjs';
import odds from './the-odds.mjs';
import tank from './tank-by-keys.mjs';
export const save = 'new-player', url = '?city=city';
/** the walk's own part takes the coin and waits for the Friday, which comes with mission 6: here it only takes the coin */
const coin = ['one coin', 60, async (w) => {
  const v = await w.until((q) => q.use === 'Put it in', 10); if (!w.check('a coin can be put in', v.use === 'Put it in', w.text(v))) return; await w.key('KeyE'); await w.wait(6000);
  w.check('no Friday comes yet, and nothing of it is in his log', await w.p.evaluate(() => !window.one.mmo.quests.some((q) => q.id === 'the-odds')), await w.words(300));
}];
export default free(
  { id: 'the-long-hour', level: 1, parts: clock, only: ['the new tooth'] },
  { id: 'the-man-in-the-tank', level: 1, parts: tank, only: ['kettle', 'up', 'tank'], ends: 'line' },
  { id: 'the-odds', level: 1, parts: [...odds, coin], only: ['way', 'talk', 'one coin'], ends: 'friday' },
  { id: 'the-windows-still-dark', level: 2, parts: windows, only: ['rail'], ends: 'book' },
);
