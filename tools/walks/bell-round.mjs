// The bell makers' round, by keys: out of Kite Roofs' lane through the gate in the cane fence, round three sides of the gardens' pier to the south's end and all the way back; through the arch into the lane of poles; the cracked bell, found by ear three times;
// the bar of tin for the tuner; what lies behind the houses; and the view. As one is who comes there: on level 16.
export const reads = [['src/districts/bell-round/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']], save = 'after-mission-6', as = { level: 16, coins: 300 };
const Y = 395.1, RING = [[203, -133], [205.6, -133], [209, -134.6], [208.8, -145], [210.5, -150.5], [210.6, -157.4], [213.5, -158.8], [218, -160.9], [226, -161.4], [230.6, -161.8], [231.6, -156.4], [241, -155.6], [248.6, -153.4], [247.6, -141], [243, -138], [240.5, -134], [239, -118.5], [234, -114.8], [230, -112.2], [220, -112.9]], ARM = [[209, -133.6], [211.9, -131.4], [212.2, -127], [212.3, -121], [210.4, -118]];
async function goes(w, what, way) {
  for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, .7, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.4 || Math.abs(v.y - 395) > .8 || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x}, ${z}; ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
const takes = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
export default [
  ['ways', 400, async (w) => {
    if (!(await w.arrives('kite-roofs/stop'))) return; await w.put([202.6, Y, -133], w.EAST, 1500);
    await goes(w, 'in at the gate and round to the south\'s end', RING); await goes(w, 'and all the way back, out at the gate', [...RING].reverse()); await goes(w, 'through the arch into the lane of poles', ARM); await goes(w, 'and out of it again', [...ARM].reverse());
  }],
  ['bells', 240, async (w) => {
    await w.arrives('kite-roofs/stop'); await w.put([222.8, Y, -108.3], w.EAST, 1500); const v = await w.until((q) => q.use, 6); if (!w.check('the round begins at the row', v.use === 'Tap along the row', w.text(v))) return;
    /* (he listens: what the game plays is written down for him) */ await w.p.evaluate(() => { const g = window.one.game, was = g.sound; window.heard = []; g.sound = function (id, ...more) { window.heard.push(id); return was.call(this, id, ...more); }; });
    await w.key('KeyE'); await w.wait(1200); let found = 0; const last = () => w.p.evaluate(() => window.heard.splice(0));
    for (let turn = 0; turn < 8 && found < 3; turn++) for (let k = 0; k < 11 && found < 3; k++) {
      const x = 222.8 + .8 * (turn % 2 ? 10 - k : k); await w.e.walk(x, -108.6, .18, 5, { flat: true }); await last(); await w.key('KeyE', 60); await w.wait(250); if (!(await last()).includes('table_tap')) continue;
      await w.key('KeyE', 1000); await w.wait(300); if ((await last()).includes('quest_step')) { found++; w.say('   cracked:', x.toFixed(1)); }
    }
    w.check('he finds three cracked bells by ear', found === 3, w.text(await w.is())); await w.wait(2200); const said = await w.words(); w.check('and the round is over', said.includes('Once more'), said.slice(0, 200)); await w.press('Leave');
  }],
  ['tin', 260, async (w) => {
    await w.arrives('kite-roofs/stop'); const had = await paid(w); await w.put([210.8, Y, -153.4], w.NORTH, 1500); await w.e.walk(210.9, -156.4, .35, 10, { flat: true }); await takes(w, 'the bar of tin is to be had');
    for (const [x, z] of [...RING.slice(5, -1), [231.6, -112]]) await w.e.walk(x, z, .7, 16, { flat: true }); await w.e.walk(232.6, -110.2, .4, 10, { flat: true }); await takes(w, 'and he gives it to the tuner'); w.check('that is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['finds', 200, async (w) => {
    await w.arrives('kite-roofs/stop'); await w.put([231.6, Y, -154.6], w.SOUTH, 1500); await w.e.walk(231.8, -146, .35, 10, { flat: true }); await takes(w, 'something lies behind the wall');
    await w.put([211.4, Y, -144.2], w.EAST, 1500); for (const x of [213, 217, 220.8]) await w.e.walk(x, -144.2, .4, 12, { flat: true }); await takes(w, 'and something between the house and the pier'); await w.put([247.2, Y, -136], w.NORTH, 1500); await w.e.walk(248.4, -134, .4, 10, { flat: true }); const v = await w.is(); w.check('the view is to be had', !!v.use, w.text(v));
  }],
];
