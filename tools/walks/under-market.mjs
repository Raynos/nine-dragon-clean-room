// Under the Night Market, by keys: down the stair from The Well's street, over the landing and round to the endless rope, and all the way back up; out over the covered bridge to the ring street and back; the bowls for the loader;
// the view and the two finds; and a fall down the light well, past the ropes: nothing of them may hold him. As one is who comes there: on level 5.
export const opens = ['under-market'], reads = [['src/districts/under-market/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']], save = 'after-mission-6', as = { level: 5, coins: 60 };
const Y = 178.1, WAY = [[12.6, 89], [10.6, 89.2], [6, 90.4], [-1, 90.4], [-7, 90], [-10.6, 90.1], [-16, 90.6], [-22, 91.6], [-22.8, 96], [-23.2, 101.6], [-23.2, 105.2], [-22.5, 109], [-22.5, 117.6], [-21, 122.3], [-16.4, 122.3], [-12.2, 121.4], [-11.4, 118.2]], BRIDGE = [[-2.7, 90.4], [-2.7, 85], [-2.7, 78], [-2.7, 60], [-2.7, 50], [-2, 43]];
async function goes(w, what, way, y = 178) {
  for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, .6, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.3 || Math.abs(v.y - y) > .8 || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x}, ${z}; ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
/** two flights a turn: down the northern one's side or up it, by the landings' middles */
async function stairs(w, what, corners) {
  for (const [i, [x, y, z]] of corners.entries()) { await w.e.walk(x, z, .5, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.2 || Math.abs(v.y - y) > 1) return w.check(what, false, `corner ${i + 1} of ${corners.length}, meant ${x}, ${y}, ${z}; ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
/** from 211 down to 178: from the western landing by the southern flight to the eastern one, half a storey lower, and by the northern flight back to the western */
const DOWN = [[12.6, 211, 90.6], [19.4, 207.2, 90.6], [19.4, 207.2, 87.4], [12.6, 203.5, 87.4], [12.6, 203.5, 90.6], [19.4, 199.7, 90.6], [19.4, 199.7, 87.4], [12.6, 196, 87.4], [12.6, 196, 90.6], [19.2, 193, 90.6], [19.2, 193, 87.4], [12.6, 190, 87.4], [12.6, 190, 90.6], [19.2, 187, 90.6], [19.2, 187, 87.4], [12.6, 184, 87.4], [12.6, 184, 90.6], [19.2, 181, 90.6], [19.2, 181, 87.4], [12.6, 178, 87.4]];
const takes = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
export default [
  ['stair', 300, async (w) => { if (!(await w.arrives('the-well/stop'))) return; await w.put([12.6, 211.1, 88], w.SOUTH, 1500); await stairs(w, 'down the stair from 211 to 178', DOWN); await stairs(w, 'and up again', [...DOWN].reverse()); }],
  ['ways', 300, async (w) => {
    await w.arrives('the-well/stop'); await w.put([12.6, Y, 88.4], w.WEST, 1500); await goes(w, 'from the stair\'s foot to the endless rope', WAY); await goes(w, 'and all the way back', [...WAY].reverse());
    await w.put([-2.7, Y, 91], w.NORTH, 1000); await goes(w, 'over the bridge to the ring street', BRIDGE); await goes(w, 'and back', [...BRIDGE].reverse());
  }],
  ['bowls', 200, async (w) => {
    await w.arrives('the-well/stop'); const had = await paid(w); await w.put([-22.4, Y, 106.6], w.SOUTH, 1500); await w.e.walk(-22.9, 109.4, .35, 10, { flat: true }); await takes(w, 'the pile of bowls is to be had');
    await goes(w, 'with them round the washing-up', WAY.slice(11)); await w.e.walk(-11, 118.3, .35, 8, { flat: true }); await takes(w, 'and he hands them to the loader'); w.check('that is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['finds', 220, async (w) => {
    await w.arrives('the-well/stop'); await w.put([-10.4, Y, 98.8], w.SOUTH, 1500); await w.e.walk(-10.4, 101.8, .35, 10, { flat: true }); await takes(w, 'something lies behind the home in the corner'); await w.put([9.7, Y, 98.6], w.SOUTH, 1500); await w.e.walk(9.7, 102, .35, 10, { flat: true }); await takes(w, 'and something behind the other one');
    await w.put([-7.7, Y, 98.6], w.SOUTH, 1500); await w.e.walk(-7.6, 102.6, .4, 10, { flat: true }); await w.e.walk(-6.8, 103, .35, 8, { flat: true }); const v = await w.is(); w.check('the view is to be had', !!v.use, w.text(v));
  }],
  ['leap', 120, async (w) => {
    /* (under the planks of the Dyers' Hall, between the two strands and their trays) */ await w.arrives('the-well/stop'); let low = 999; await w.put([-7.6, 205, 118.2], w.EAST, 0); for (let i = 0; i < 60; i++) { await w.wait(200); const v = await w.is(); low = Math.min(low, v.y); if (v.y < 150) break; } w.check('he falls past the ropes and the storey', low < 150, `lowest ${low}`);
  }],
];
