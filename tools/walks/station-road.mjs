// Station Road's way north: from the road under the arch to the foot of the open stair, up its twelve landings to Tower Road at 330 m by real keys,
// leaps at every railing on the way, the page closed and opened again half way up and over the seam to The Four Towers. Then the three gaps in the road's railing.
export const save = 'after-mission-6', as = { level: 8, coins: 900 };
/** from where he is to x, z by the W key, corrected as he goes; how near he came */
const goes = async (w, x, z, near = .5, secs = 7) => {
  const looks = (v) => w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(v.x - x, v.z - z)); let v = await w.is(); await looks(v); await w.p.keyboard.down('KeyW');
  for (const end = Date.now() + secs * 1000; Date.now() < end && Math.hypot(x - v.x, z - v.z) > near;) { await w.wait(34); v = await w.is(); await looks(v); }
  await w.p.keyboard.up('KeyW'); await w.wait(120); v = await w.is(); const far = Math.hypot(x - v.x, z - v.z); if (far > near + .7) w.say(`   not at ${x}, ${z}:`, w.text(v)); return far;
};
/** he runs and leaps twice from [x, y, z] towards [x, z] */
const leap = (w, what, at, to, low) => w.leaps(what, at, Math.atan2(to[0] - at[0], to[1] - at[2]), low);
const ROUND = [[115.2, -107.3], [120.5, -108.1], [120.4, -110.1], [115.2, -109.6], [114, -108.4]];

export default [
  ['stair', 150, async (w) => {
    await w.open(); await w.put([111, 250.4, -96], w.NORTH, 1500); await goes(w, 113.6, -106.8); let up = 0;
    for (; up < 12; up++) { for (const [x, z] of ROUND) await goes(w, x, z, .45); const v = await w.is(); if (Math.abs(v.y - 250 - (up + 1) * 20 / 3) > .8) break; }
    w.check('he walks up all twelve landings', up === 12, `${up}, ${w.text(await w.is())}`); await goes(w, 114.5, -104.3); const far = await goes(w, 124, -104.6, .5, 6), v = await w.is(); w.check('and on over the seam to Tower Road', far < 1.5 && Math.abs(v.y - 330) < 1.2 && v.hp > 0, w.text(v));
  }],
  ['leaps', 60, async (w) => {
    await leap(w, 'the south parapet at the head', [114, 330.2, -101.8], [115.5, -90], 328); await leap(w, 'the west railing at the head', [112.4, 330.2, -106.5], [102, -106], 328);
    await leap(w, 'the railing at 290, west', [112.6, 290.2, -104], [104, -103], 288); await leap(w, 'the railing at 290, to the iron bridge', [112, 290.2, -109.6], [114.5, -116], 288); await leap(w, 'the railing at 310, west', [112.6, 310.2, -104], [104, -103], 308); await leap(w, 'the railing at 270, west', [112.6, 270.2, -104], [104, -103], 268);
    await leap(w, 'the terrace', [121, 250.4, -61], [116, -55], 248.5); await leap(w, 'the shutter in the west', [107, 250.4, -74], [98, -85], 248.5);
  }],
  ['road', 60, async (w) => { await w.put([148, 250.3, -38], w.NORTH); let lost = 0; for (const [x, z] of [[143, -46.6], [142.4, -51.5], [139.5, -57], [121, -61], [107, -74], [112, -78.6], [126, -74.8], [133, -70], [126, -74.8], [113.5, -84], [111, -96]]) if (await goes(w, x, z, .9, 6) > 1.6) lost++; w.check('from the road to the foot of the stair', !lost, w.text(await w.is())); }],
  ['again', 90, async (w) => { await w.put([113.4, 290.2, -106.8], w.WEST, 4000); await w.again('at 290'); const far = await goes(w, 112.6, -104, .5, 4); w.check('and he walks on', far < 1.2, w.text(await w.is())); }],
  // left luggage sells what nobody has fetched
  ['shop', 50, async (w) => {
    await w.put([178.01, 250.3, 1.06], 2.53, 1000); const v = await w.until((q) => q.use, 5); if (!w.check('there is something to do at left luggage', !!v.use, w.text(v))) return;
    await w.key('KeyE'); await w.wait(1500); w.say('   it says:', await w.words()); const there = await w.press('Buy for'), is = await w.until((q) => q.coins < v.coins, 5);
    w.check('he buys a thing and pays for it', is.coins < v.coins, `${v.coins} to ${is.coins} coins, the button ${there ? 'was' : 'was not'} there`); await w.key('Escape'); await w.wait(600);
  }],
  // through the hall one comes out at the tea counter, and by its steps to the road again
  ['through', 60, async (w) => { await w.put([184.5, 250.3, 12.05], w.EAST, 900); let lost = 0; for (const [x, z] of [[192, 12.05], [199.5, 11.9], [202.4, 12.4], [202.45, 18.8], [202.4, 21.2], [196, 20.3], [187, 19.4]]) if (await goes(w, x, z, .7, 7) > 1.4) lost++; w.check('through the hall, past the tea counter and round to the road', !lost, w.text(await w.is())); }],
  // whoever goes out through a gap in the railing over the drop is set back on the road, alive
  ['gaps', 90, async (w) => {
    for (const [x, z, ox, oz] of [[175.44, 10.35, 162.36, 16.83], [162.61, -16.74, 149.79, -9.76], [148.51, -39.69, 137.42, -30.19]]) for (const jumps of [false, true]) {
      await w.put([x, 250.4, z], Math.atan2(ox - x, oz - z)); let out = 0, back = 0, low = 999; await w.p.keyboard.down('KeyW'); if (jumps) { await w.wait(260); await w.key('Space'); }
      for (const from = Date.now(); Date.now() - from < 9000 && !back;) { await w.wait(120); const v = await w.is(); low = Math.min(low, v.y); if (!out && Math.hypot(v.x - x, v.z - z) > 3.2) out = Date.now(); if (out && Date.now() - out > 500) await w.p.keyboard.up('KeyW'); if (out && v.y > 249.8 && low < 249) back = Date.now(); }
      await w.p.keyboard.up('KeyW'); await w.wait(500); const v = await w.is(); w.check(`${jumps ? 'leaping' : 'walking'} out at ${x}, ${z}: he is set back on the road`, out && back && v.hp > 0, `${back ? `${((back - out) / 1000).toFixed(1)} s, ` : out ? 'not set back, ' : 'he did not get out, '}${w.text(v)}`);
    }
  }],
];
