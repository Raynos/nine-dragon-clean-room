// The low road's western half, by keys: from the river bank through the gate in the fence, round the foot of the main tower and over the market's ground to the stair below Red Door, up its first
// flight, and all the way back; the wick men and their contract; the lent lantern for the other end. As one is who comes there: on level 8.
export const save = 'after-mission-6', as = { level: 8, coins: 100 };
const Y = 64.1, WICK = 'low-road.wick';
/** from the bank's paving through the gate and along the road (WAY in src/districts/low-road/where.ts), and on to the foot of the stair */
const WAY = [[-55, 50.6], [-46, 50.6], [-40, 49], [-31, 49.4], [-22, 53], [-12, 57.6], [2, 59.4], [16, 58.6], [28, 56.4], [40, 54.6], [54, 54], [66, 54], [69.4, 58.6], [73, 60.6], [79, 59.6], [86, 57.2], [95.4, 56], [98.6, 50], [103, 48]], FOOT = [[112, 48], [123, 48.4], /* (round the pillar) */ [126.4, 45.9], [125.4, 42.1]];
/** the wick men stand beside the way: if they come he fights them and goes on */
async function goes(w, what, way) {
  for (const [i, [x, z]] of way.entries()) {
    await w.e.walk(x, z, .7, 16, { flat: true });
    for (let k = 0; k < 4 && (await w.e.see())?.men.length; k++) { const r = await w.e.fight(70); w.say('   a fight on the way', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, low: r.low })); if (r.down) break; /* (the fight has carried him off the line: first back to the corner before, or a house's side holds him) */ if (i) await w.e.walk(...way[i - 1], .7, 16, { flat: true }); await w.e.walk(x, z, .7, 16, { flat: true }); }
    const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.4 || Math.abs(v.y - 64) > .5 || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x}, ${z}; ${w.text(v)}`);
  }
  return w.check(what, true, w.text(await w.is()));
}
const takes = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
/** how many were paid before he met the wick men for the first time: on the way there he may beat them, and is paid then */ let before = null;
export default [
  ['there', 300, async (w) => { if (!(await w.arrives('low-road/stop'))) return; before = await paid(w); await w.put([-55, Y, 48], w.EAST, 2500); await goes(w, 'from the bank to the end of the road', WAY); await goes(w, 'and to the foot of the stair up to Red Door', FOOT); }],
  ['back', 300, async (w) => { await w.arrives('low-road/stop'); await w.put([125.4, Y, 42.1], w.WEST, 2500); await goes(w, 'from the stair back to the bank', [...WAY, ...FOOT].reverse()); }],
  ['gang', 240, async (w) => {
    await w.arrives('low-road/stop'); await w.put([10, Y, 60.4], w.EAST, 1500); const had = before ?? await paid(w); if (await paid(w) > had) return w.check('the contract was paid on the way there', true, `${await paid(w)} done, ${had} before`);
    for (let i = 0; i < 3 && (await paid(w)) === had; i++) { await w.until((q) => q.men, 90, WICK); if (!(await w.gang(WICK, [12, Y, 61], w.EAST, { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid(w)) > had, w.text(await w.is()));
  }],
  ['lantern', 200, async (w) => {
    await w.arrives('low-road/stop'); const had = await paid(w); await w.put([-27.6, Y, 51.6], w.WEST, 1500); await w.e.walk(-29.2, 53.7, .3, 8, { flat: true }); await takes(w, 'a lantern is to be had');
    await w.put([97, Y, 55.6], w.WEST, 1500); await w.e.walk(96.2, 50.2, .4, 10, { flat: true }); await takes(w, 'and she takes it back at the other end'); w.check('that is paid as well', (await paid(w)) > had, w.text(await w.is()));
  }],
];
