// The ice yard behind the Drowned Market, by keys: in from the low road in the north, past the carp and the ice to the lane beside the Drum, down it to the south end and all the way back; round by the eastern side;
// the block of ice for the fish seller; and what lies in the two corners. As one is who comes there: on level 5.
export const opens = ['ice-yard'], save = 'after-mission-6', as = { level: 5, coins: 60 };
const Y = 64.1, WAY = [[46.6, 91], [46.6, 95], [49.4, 102], [50.4, 110], [48, 118], [49.4, 127], [55, 133.6], [61.4, 137.6], [66.6, 141], [68.6, 147], [69.2, 157], [69.6, 166]], ROUND = [[64, 102], [69, 106], [70, 118], [69.6, 128], [66.6, 140]];
async function goes(w, what, way) {
  for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, .7, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.4 || Math.abs(v.y - 64) > .8 || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x}, ${z}; ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
const takes = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
export default [
  ['ways', 300, async (w) => {
    if (!(await w.arrives('low-road-east/stop'))) return; await w.put([46.6, Y, 88.6], w.SOUTH, 1500);
    await goes(w, 'from the low road through the yard to the lane\'s end', WAY); await goes(w, 'and all the way back', [...WAY].reverse()); await w.put([58, Y, 102.6], w.EAST, 1000); await goes(w, 'round by the eastern side into the lane', ROUND); await goes(w, 'and back', [...ROUND].reverse());
  }],
  ['ice', 200, async (w) => {
    await w.arrives('low-road-east/stop'); const had = await paid(w); await w.put([44.6, Y, 100.4], w.WEST, 1500); await w.e.walk(42, 101, .4, 10, { flat: true }); await takes(w, 'the block of ice is to be had');
    for (const [x, z] of WAY.slice(3, 10)) await w.e.walk(x, z, .7, 16, { flat: true }); await w.e.walk(72.5, 152.2, .35, 10, { flat: true }); await takes(w, 'and he gives it to the fish seller'); w.check('that is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['finds', 140, async (w) => {
    await w.arrives('low-road-east/stop'); await w.put([44.4, Y, 129.4], w.SOUTH, 1500); await w.e.walk(44.7, 133.4, .4, 10, { flat: true }); await takes(w, 'something lies behind the stack');
    await w.put([72.6, Y, 113.6], w.NORTH, 1500); await w.e.walk(73.2, 107, .5, 10, { flat: true }); await w.e.walk(74.8, 105.8, .4, 10, { flat: true }); await takes(w, 'and something in the corner by the Drum');
  }],
];
