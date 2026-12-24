// The lunch line by keys, for somebody of level 3: from the north road through one opening of its low wall, along the rope past the tables and the wheel, out by the other, and back; to both sheds; the tin
// fishers with their contract; the race against the tins; what is hidden; and the page opened there again.
import { goes } from './round-hall.mjs';
export const opens = ['lunch-line'], save = 'after-mission-6', as = { level: 3, coins: 120 };

const Y = 250.12, THIEVES = 'lunch-line.thieves', up = (way) => way.map(([x, z, near]) => [x, Y, z, ...(near ? [near] : [])]), back = (way) => [...way].reverse();
const WAY = up([[-101.6, -101.4], [-107.4, -101.7], [-113.6, -103.6], [-117.6, -105.4], [-117.6, -114], [-117.8, -124], [-117.7, -133.4], [-112.6, -133.8], [-106.8, -133]]), SOUTH = up([[-117.8, -105.4], [-117.8, -92], [-116.6, -90.4]]), NORTH = up([[-117.7, -133.4], [-117.4, -140.6]]);
export default [
  ['through', 200, async (w) => { if (!(await w.arrives('kitchen-line/stop'))) return; await w.put([-101.4, Y + .1, -103], -Math.PI / 2, 4000); if (!(await goes(w, 'from the road through the wall, along the rope and out again', WAY))) return; await goes(w, 'and the same way back', back(WAY)); }],
  ['sheds', 120, async (w) => { await w.put([-117.7, Y + .1, -105], Math.PI, 1500); if (!(await goes(w, 'to the packing shed and back', [...SOUTH, ...back(SOUTH)]))) return; await w.put([-117.7, Y + .1, -132], Math.PI, 1000); await goes(w, 'to the other shed and back', [...NORTH, ...back(NORTH)]); }],
  ['thieves', 170, async (w) => { await w.put([-117.6, Y + .1, -101], Math.PI, 2500); await w.gang(THIEVES, [-117.6, Y + .1, -104.4], Math.PI, { men: 3, most: 110 }); }],
  ['race', 90, async (w) => {
    await w.put([-117.7, Y + .1, -92], Math.PI, 1500); const was = await w.is(), v = await w.until((q) => q.use, 6); if (!w.check('one can start running', !!v.use, w.text(v))) return; await w.key('KeyE'); await w.p.keyboard.down('ShiftLeft'); for (const [x, z] of [[-117.7, -104], [-117.7, -118], [-117.7, -130], [-117.6, -139.4]]) await w.e.walk(x, z, .9, 9, { flat: true }); await w.p.keyboard.up('ShiftLeft');
    const n = await w.until((q) => q.coins > was.coins, 6); w.check('he is faster than lunch', n.coins > was.coins, `${was.coins} to ${n.coins}; ${w.text(n)}`);
  }],
  ['finds', 90, async (w) => { for (const [what, x, z, turn] of [['satchel behind the basin', -112.2, -117.6, 0], ['bundle behind the packing shed', -122.2, -86, 90], ['suitcase behind the other shed', -120.2, -146, 0]]) await w.find([x, Y, z], turn * Math.PI / 180, what); }],
  ['again', 90, async (w) => { await w.put([-117.6, Y + .1, -119], 0, 1500); await w.again('at the lunch line'); }],
];
