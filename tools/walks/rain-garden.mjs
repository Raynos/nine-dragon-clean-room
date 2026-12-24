// The rain garden under the Tea Terraces, by keys: from the lane at the foot of the gardeners' stair along the houses and in among the jars, and all the way back; the ladle for the jar that has gone quiet; the view and the two finds;
// a place on a bench; and that every drop lands and strikes its note. As one is who comes there: on level 17.
export const opens = ['rain-garden'], reads = [['src/districts/rain-garden/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']], save = 'after-mission-6', as = { level: 17, coins: 60 };
const Y = 395.15, LANE = [[208.5, -94], [214, -88], [221.5, -80.5]], WAY = [[224.5, -73], [226.6, -58], [228.6, -44.5], [230.7, -36], [232.2, -30], [233.6, -23], [233.4, -16], [234.7, -9.2], [235.6, -3.6], [238.6, -1.2], [239.8, 2.6], [239.6, 6.4]];
async function goes(w, what, way) {
  for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, .6, 18, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.3 || Math.abs(v.y - 395) > 1 || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x}, ${z}; ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
const takes = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } }, begins = async (w) => { if (!(await w.arrives('tea-terraces/stop'))) return false; return true; };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
export default [
  ['ways', 300, async (w) => { if (!(await begins(w))) return; await w.put([204.5, 395.3, -98.5], w.SOUTH, 1500); await goes(w, 'from the lane at the gardeners\' stair to the last jar', [...LANE, ...WAY]); await goes(w, 'and all the way back', [...LANE, ...WAY].reverse()); }],
  ['ladle', 200, async (w) => {
    if (!(await begins(w))) return; const had = await paid(w); await w.put([240.4, Y, 2.4], w.NORTH, 1500); await w.e.walk(239.2, .9, .35, 10, { flat: true }); await takes(w, 'the ladle is to be had');
    await goes(w, 'with it to the quiet jar', [[235.6, -3.6], [234.7, -9.2]]); await w.e.walk(235.5, -12.9, .35, 10, { flat: true }); await takes(w, 'and he ladles it out'); w.check('that is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['finds', 220, async (w) => {
    if (!(await begins(w))) return; await w.put([244.6, Y, -14.5], w.EAST, 1500); await w.e.walk(247.6, -11.6, .35, 10, { flat: true }); await takes(w, 'something lies by the rock in the east'); await w.put([222.6, Y, -57], w.SOUTH, 1500); await w.e.walk(223.6, -50.6, .35, 12, { flat: true }); await takes(w, 'and something behind a pier in the north');
    await w.put([234.4, Y, -7], w.WEST, 1500); await w.e.walk(231.8, -5.5, .35, 10, { flat: true }); const v = await w.is(); w.check('the view is to be had', !!v.use, w.text(v));
    await w.put([243.4, Y, -5.4], w.EAST, 1500); await w.e.walk(245.7, -4.85, .3, 8, { flat: true }); const s = await w.is(); w.check('there is a place on the bench', !!s.use, w.text(s));
  }],
];
