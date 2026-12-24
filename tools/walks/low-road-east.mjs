// The low road's eastern half, by keys: from the river bank between the pillars, past the houses and under the net to the Drowned Market's lane, and all the way back; the net men and their contract;
// the shoe for the man on the bench. As one is who comes there: on level 8.
export const save = 'after-mission-6', as = { level: 8, coins: 100 }, opens = ['low-road-east'];
const Y = 64.1, NET = 'low-road-east.net';
/** the middle of the way (WAY in src/districts/low-road-east/where.ts), and on into the market's lane */
const WAY = [[-42.4, 87.8], [-30, 89], [-18, 89], [-6, 89], [6, 88.8], [12.6, 88.4], [14.4, 82], [20, 80.8], [31, 82.4], [44, 82.8], [56, 83.4], [70, 81.4], [84, 81], [91, 89.4], [103, 89.4]], LANE = [[112, 89], [122, 86], [131, 78]];
/** the net men stand on the way: he fights them and goes on */
async function goes(w, what, way) {
  for (const [i, [x, z]] of way.entries()) {
    await w.e.walk(x, z, .7, 16, { flat: true });
    for (let k = 0; k < 4 && (await w.e.see())?.men.length; k++) { const r = await w.e.fight(70); w.say('   a fight on the way', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, low: r.low })); if (r.down) break; await w.e.walk(x, z, .7, 16, { flat: true }); }
    const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.4 || Math.abs(v.y - 64) > .5 || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x}, ${z}; ${w.text(v)}`);
  }
  return w.check(what, true, w.text(await w.is()));
}
const takes = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
export default [
  ['there', 300, async (w) => { if (!(await w.arrives('low-road-east/stop'))) return; await w.put([-41.4, Y, 87.8], w.EAST, 1500); await goes(w, 'from the bank to the end of the road', WAY); await goes(w, 'and into the market\'s lane', LANE); }],
  ['back', 300, async (w) => { await w.arrives('low-road-east/stop'); await w.put([131, Y, 78], w.WEST, 2500); await goes(w, 'out of the market\'s lane and back to the bank', [...WAY, ...LANE].reverse()); }],
  ['gang', 240, async (w) => {
    await w.arrives('low-road-east/stop'); await w.put([42, Y, 83], w.EAST, 1500); const had = await paid(w);
    for (let i = 0; i < 3 && (await paid(w)) === had; i++) { await w.until((q) => q.men, 90, NET); if (!(await w.gang(NET, [44, Y, 84], w.EAST, { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['shoe', 200, async (w) => {
    await w.arrives('low-road-east/stop'); const had = await paid(w); await w.put([-34.6, Y, 83.4], w.NORTH, 1500); await w.e.walk(-34.2, 81.5, .4, 8, { flat: true }); await takes(w, 'the shoe is to be had');
    await w.put([70, Y, 81.6], w.EAST, 1500); await w.e.walk(74.4, 81.2, .4, 10, { flat: true }); await takes(w, 'and he gives it to the man on the bench'); w.check('that is paid as well', (await paid(w)) > had, w.text(await w.is()));
  }],
];
