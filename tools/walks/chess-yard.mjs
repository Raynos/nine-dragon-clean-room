// The chess yard, by keys: in from the painters' yard, over the board under the lanterns, past the stone tables and up the lane to the carousel, and back; the men who cut the wires; the way of the
// horse; the mended lantern for the caller; the seat on the steps. As one is who comes there: on level 8.
export const opens = ['chess-yard'], save = 'after-mission-6', as = { level: 8, coins: 100 };
const Y = 64.1, GANG = 'chess-yard.wires', SOUTH = [[87, 4], [86.6, -.8], [86.2, -5], [86, -11], [84.6, -15.4], [78, -14.6], [71.5, -15.4], [62.6, -17]], NORTH = [[62.6, -24.6], [62.8, -30], [64.2, -36.4], [64.4, -44], [58.4, -46.6], [54.8, -46.3], [50.6, -46.9]];
/** the gang stands beside the lane: he fights them and goes on */
async function goes(w, what, way) {
  for (const [i, [x, z]] of way.entries()) {
    await w.e.walk(x, z, .7, 16, { flat: true }); for (let k = 0; k < 4 && (await w.e.see())?.men.length; k++) { const r = await w.e.fight(70); w.say('   a fight on the way', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, low: r.low })); if (r.down) break; await w.e.walk(x, z, .7, 16, { flat: true }); }
    const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.4 || Math.abs(v.y - 64) > .8 || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x}, ${z}; ${w.text(v)}`);
  }
  return w.check(what, true, w.text(await w.is()));
}
const takes = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
/** the next contract hangs at the board in the south of the yard: `name` is taken there */
const board = async (w, name) => { await w.put([88.2, Y, -4], w.SOUTH, 1500); await w.e.walk(88.3, -2.6, .4, 8, { flat: true }); const v = await w.until((q) => /work/i.test(q.use ?? ''), 6); w.check('there is work to be had', /work/i.test(v.use ?? ''), w.text(v)); if (!v.use) return; await w.key('KeyE'); await w.wait(900); w.check(`he takes "${name}"`, await w.press(name), (await w.words(900)).slice(0, 200)); await w.wait(700); };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
export default [
  ['ways', 300, async (w) => { if (!(await w.arrives('low-road-east/stop'))) return; await w.put([87, Y, 6], w.NORTH, 1500); await goes(w, 'from the painters over the board to the tables', SOUTH); await goes(w, 'up the lane and through under the arch to the carousel', NORTH); await goes(w, 'and all the way back', [...SOUTH, ...NORTH].reverse()); }],
  ['gang', 240, async (w) => {
    await w.arrives('low-road-east/stop'); const had = await paid(w); if (had) return w.check('the contract was paid on the way there', true, `${had} done`); await w.put([62.8, Y, -29], w.NORTH, 1500);
    for (let i = 0; i < 3 && (await paid(w)) === had; i++) { await w.until((q) => q.men, 90, GANG); if (!(await w.gang(GANG, [63, Y, -32], w.NORTH, { pays: false }))) return; await w.wait(3000); } w.check('the contract is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['horse', 120, async (w) => {
    await w.arrives('low-road-east/stop'); await board(w, 'The way of the horse'); const had = await paid(w); await w.put([78.6, Y, -3.6], w.WEST, 1500); await w.e.walk(77.05, -2.2, .4, 8, { flat: true }); await takes(w, 'he may start as the horse');
    for (const [f, r] of [[2, 2], [4, 3], [3, 5], [5, 6], [6, 8]]) await w.e.walk(75.4 + f * 1.65, -2.2 - r * 1.65, .5, 8, { flat: true }); await w.wait(1500); w.check('over the river as the horse goes: that is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['lantern', 160, async (w) => {
    await w.arrives('low-road-east/stop'); await board(w, 'One soldier short'); const had = await paid(w); await w.put([68, Y, -16], w.SOUTH, 1500); await w.e.walk(68.4, -13.8, .4, 8, { flat: true }); await takes(w, 'the mended lantern is to be had');
    for (const [x, z] of [[73, -15.2], [79, -12.4]]) await w.e.walk(x, z, .8, 12, { flat: true }); await w.e.walk(87.8, -9.8, .4, 14, { flat: true }); await takes(w, 'and he gives it to the caller'); w.check('that is paid as well', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['sits', 90, async (w) => { await w.arrives('low-road-east/stop'); await w.put([88.4, Y, -14.6], w.EAST, 1500); await w.e.walk(90.4, -15, .4, 8, { flat: true }); await takes(w, 'there is a place on the steps'); await w.wait(2500); w.say('   he sits:', w.text(await w.is())); await w.key('KeyE'); await w.wait(1500); await w.e.walk(87, -12, .8, 8, { flat: true }); const v = await w.is(); w.check('and he gets up again and walks on', Math.hypot(v.x - 87, v.z + 12) < 1.4, w.text(v)); }],
];
