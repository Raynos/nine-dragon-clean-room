// The yard where the cut kites come down (D18), by keys: from Goodnight Bridge's ball court along its way between the huts and houses, over the long bridge to the platform on the tower, and all the way
// back; the men at the bridge's head; the mended kite carried out and let go; the run to where the red one lands; what is hidden; and the page opened again there.
export const save = 'after-mission-6', as = { level: 17, coins: 300 }, sets = [['src/districts/kite-fall/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const Y = 330.1, WAY = [[181.4, -69], [183.6, -62], [189.6, -56.4], [196.6, -50], [200.9, -44], [201, -37], [201.6, -31], [202.9, -24], [203, -19], [204.6, -14], [207.6, -8], [209.4, 0], [213.6, 8.4], [215.7, 16.6], [216.6, 20.4], [218, 24.4], [219.6, 29], [220, 35]];
const span = (s) => [218.6 - .767 * s, 37.5 + .641 * s], BRIDGE = [span(3), span(12), span(22), span(32), span(41), span(48), [174.6, 70.6], [171.8, 68.4]];
/** past the corner of a booth, on the court's side */ const IN = [181.2, -73.6];
async function goes(w, what, way) {
  for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, .7, 18, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.4 || Math.abs(v.y - Y) > .8 || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x.toFixed(1)}, ${z.toFixed(1)}; ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
/** the yard has no travel stop: he is set down, and the place comes up round him */
const comes = async (w, at, facing) => { await w.arrives('goodnight-bridge/stop'); await w.put(at, facing, 9000); };
const takes = async (w, what) => { const v = await w.until((q) => q.use, 5); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
export default [
  ['ways', 420, async (w) => {
    await comes(w, [184.6, 330.1, -76.6], w.SOUTH);
    await goes(w, 'from the ball court through the yard to the bridge\'s head', [IN, ...WAY]); await w.gang('kite-fall.toll', [220, Y, 28], w.SOUTH, { men: 3 }); await w.wait(1500);
    await goes(w, 'over the long bridge to the platform on the tower', BRIDGE); await goes(w, 'and all the way back to the ball court', [...[...WAY, ...BRIDGE].reverse(), IN, [184.6, -76.2]]);
  }],
  ['again', 300, async (w) => {
    await comes(w, [201, Y, -42], w.SOUTH); const had = await paid(w); await w.put([201.4, Y, -39.6], w.WEST, 1500); await takes(w, 'the mender hands him a kite'); await w.put([176, 330, 71.4], w.WEST, 1500); await w.e.walk(171.6, 68.2, .4, 12, { flat: true });
    await takes(w, 'and he lets it go from the platform'); w.check('that is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  // (the yard's contracts come one after another: the toll, the kite, the names, the run)
  ['names', 200, async (w) => {
    await comes(w, [201, Y, -42], w.SOUTH); const had = await paid(w); for (const [x, z, f] of [[205.9, -37.6, w.EAST], [215.4, 14.8, w.WEST], [217.1, -26.8, w.EAST]]) { if ((await paid(w)) > had) break; await w.put([x, Y, z], f, 1200); const v = await w.until((q) => q.use, 4); w.say(`   kites at ${x}, ${z}: ${v.use ?? 'nothing to read'}`); if (v.use) { await w.key('KeyE'); await w.wait(1500); } }
    w.check('one of the names is the right one, and that is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['red', 200, async (w) => {
    await comes(w, [201, Y, -42], w.SOUTH); const had = await paid(w); await w.put([200.9, Y, -45.4], w.SOUTH, 1500); await takes(w, 'the run is to be had'); for (const [x, z] of [[201, -36], [202.6, -26], [203, -19], [204.6, -14], [207.6, -7.6], [209.6, 1], [213.6, 9]]) await w.e.walk(x, z, .7, 12, { flat: true, run: true }); await w.wait(1500);
    w.check('he is there in time', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['finds', 200, async (w) => {
    await comes(w, [201, Y, -42], w.SOUTH); for (const [what, x, y, z, turn] of [['satchel behind the hut', 213.6, Y, -21.4, 40], ['red bundle in the corner', 186.6, Y, -57.2, 150], ['cane case on the bridge', 218.6 - .767 * 30 + .3, 330.02, 37.5 + .641 * 30 + .2, 40]]) await w.find([x, y, z], turn * Math.PI / 180, what);
    await w.put([178.2, 330.02, 75.8], w.WEST, 1500); const v = await w.until((q) => q.use, 4); w.check('the view from the platform is to be had', !!v.use, w.text(v));
  }],
  ['page', 100, async (w) => { await w.put([201, Y, -40], w.SOUTH, 1500); await w.again('in the yard'); }],
];
