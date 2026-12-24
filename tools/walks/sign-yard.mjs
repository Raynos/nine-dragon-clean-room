// The sign menders' yard, by keys: in from the Drowned Market's strip under the pink sign, past the phoenix, down the lane to the drop over the bay and all the way back; round the tower by the alley;
// the red tube for the phoenix; what lies in the two corners; and the view. As one is who comes there: on level 5.
export const opens = ['sign-yard'], save = 'after-mission-6', as = { level: 5, coins: 60 };
const Y = 64.1, WAY = [[178.4, 187], [176.6, 190.6], [176, 195], [174.8, 201], [174.6, 208], [176.4, 213.4], [181.2, 217.4], [181.4, 227], [181.4, 236], [181.4, 247]], ROUND = [[181.2, 229.4], [175, 230.6], [166.8, 230.2], [166.2, 222], [166.3, 214.4], [170, 211.6], [174.6, 208]];
async function goes(w, what, way) {
  for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, .7, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.4 || Math.abs(v.y - 64) > .8 || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x}, ${z}; ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
const takes = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
export default [
  ['ways', 300, async (w) => {
    if (!(await w.arrives('drowned-market/stop'))) return; await w.put([178.6, Y, 184.4], w.SOUTH, 1500);
    await goes(w, 'from the market\'s strip through the yard to the drop', WAY); await goes(w, 'and all the way back', [...WAY].reverse()); await w.put([181.4, Y, 224], w.SOUTH, 1000); await goes(w, 'round the tower by the alley', ROUND); await goes(w, 'and back', [...ROUND].reverse());
  }],
  ['tube', 140, async (w) => {
    await w.arrives('drowned-market/stop'); const had = await paid(w); await w.put([174.6, Y, 200], w.WEST, 1500); await w.e.walk(172.6, 199.3, .35, 10, { flat: true }); await takes(w, 'the red tube is to be had');
    await w.e.walk(177.6, 200.2, .6, 12, { flat: true }); await w.e.walk(181.4, 205, .4, 12, { flat: true }); await takes(w, 'and he gives it to the man at the phoenix'); w.check('that is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['finds', 180, async (w) => {
    await w.arrives('drowned-market/stop'); await w.put([166.3, Y, 221.6], w.SOUTH, 1500); await w.e.walk(166.2, 225.4, .35, 10, { flat: true }); await takes(w, 'something lies in the alley');
    await w.put([174.6, Y, 231.2], w.EAST, 1500); await w.e.walk(176.4, 233.2, .35, 10, { flat: true }); await takes(w, 'and something behind the tower'); await w.put([181.4, Y, 243.6], w.SOUTH, 1500); await w.e.walk(181.5, 247, .4, 10, { flat: true }); const v = await w.is(); w.check('the view is to be had', !!v.use, w.text(v));
  }],
];
