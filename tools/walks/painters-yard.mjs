// The painters' yard under Red Door, by keys: in from the north under the painted palace, over the yard, down the lane to the south and back; out to the east, to the foot of the stair, and back; onto the stage;
// the pot of red for the painter; and what lies behind the bamboo. As one is who comes there early: on level 2.
export const opens = ['painters-yard'], save = 'after-mission-6', as = { level: 2, coins: 20 };
const Y = 64.1, NORTH = [[87, 1.4], [87.2, 9], [88.6, 15], [89.2, 21], [86, 27.6], [83.8, 32], [84.4, 36.6]], EAST = [[88.6, 19.6], [92, 17], [100.4, 20], [105, 25.6], [109, 31]];
async function goes(w, what, way) {
  for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, .7, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.4 || Math.abs(v.y - 64) > .8 || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x}, ${z}; ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
const takes = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
export default [
  ['ways', 300, async (w) => {
    if (!(await w.arrives('low-road-east/stop'))) return; await w.put([87, Y, 1.4], w.SOUTH, 1500);
    await goes(w, 'from the north through the yard to the south lane', NORTH); await goes(w, 'and back to the north', [...NORTH].reverse()); await goes(w, 'to the stair in the east', [...NORTH.slice(0, 3), ...EAST]); await goes(w, 'and back into the yard', [...EAST].reverse());
  }],
  /* (from outside: from where he gets up at the foot of the stair, through the arches into the yard, and back) */
  ['door', 160, async (w) => {
    if (!(await w.arrives('low-road-east/stop'))) return; await w.put([125.4, Y, 42.1], w.WEST, 1500); const IN = [[119.6, 38.6], [113.6, 33], [109, 31], [105, 25.6], [100.4, 20], [92, 17]];
    await goes(w, 'from the foot of the stair into the yard', IN); await goes(w, 'and out again to the stair', [...IN].reverse());
  }],
  ['stage', 120, async (w) => {
    await w.arrives('low-road-east/stop'); await w.put([86.4, Y, 16.4], w.WEST, 1500); await w.e.walk(80.4, 16.8, .5, 10, { flat: true }); await w.e.walk(78.4, 16.7, .6, 10, { flat: true });
    const v = await w.is(); w.check('he walks up onto the stage', v.y > 64.25 && v.x < 79.4, w.text(v)); await w.e.walk(82, 16.8, .6, 10, { flat: true }); const d = await w.is(); w.check('and down again', d.y < 64.25 && d.x > 80.6, w.text(d));
  }],
  ['red', 160, async (w) => {
    await w.arrives('low-road-east/stop'); const had = await paid(w); await w.put([95.4, Y, 16], w.EAST, 1500); await w.e.walk(96.2, 14.2, .4, 10, { flat: true }); await takes(w, 'the pot of red is to be had');
    await w.e.walk(88, 20.8, .6, 14, { flat: true }); await w.e.walk(81.9, 20.6, .4, 12, { flat: true }); await takes(w, 'and he gives it to the painter'); w.check('that is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['find', 100, async (w) => { await w.arrives('low-road-east/stop'); await w.put([98.6, Y, 21.6], w.SOUTH, 1500); await w.e.walk(99.4, 24.4, .4, 10, { flat: true }); await w.e.walk(98.3, 26.4, .4, 10, { flat: true }); await takes(w, 'something lies behind the bamboo'); }],
];
