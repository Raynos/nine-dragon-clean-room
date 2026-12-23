// The Drowned Market, for somebody of level 9: the travel stop, trader and noodles, the ring's rails, the stair down into the hall, its floor (he once fell through it),
// the lane outside from the stairs to the wall stair, the eight finds and the view that can be walked to, the card table, and his line up to the low roof.
export const save = 'after-mission-6', as = { level: 9, coins: 300 };
const RAD = Math.PI / 180, RING = 103.05, HALL = 64.3, LANE = 64.15;
/** hall degrees and metres from its middle, as in src/districts/drowned-market/where.ts, to the city's; and a way to look */
const at = (deg, r, y) => [120 + Math.cos(deg * RAD) * r, y, 140 - Math.sin(deg * RAD) * r], out = (deg) => (deg + 90) * RAD;
/** from where he is to x, z by the W key, corrected as he goes; how far off he ends */
const goes = async (w, x, z, near = .6, secs = 7) => {
  const looks = (v) => w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(v.x - x, v.z - z)); let v = await w.is(); await looks(v); await w.p.keyboard.down('KeyW');
  for (const end = Date.now() + secs * 1000; Date.now() < end && Math.hypot(x - v.x, z - v.z) > near;) { await w.wait(34); v = await w.is(); await looks(v); }
  await w.p.keyboard.up('KeyW'); await w.wait(100); v = await w.is(); const far = Math.hypot(x - v.x, z - v.z); if (far > near + .7) w.say(`   not at ${x.toFixed(1)}, ${z.toFixed(1)}:`, w.text(v)); return far;
};
/** at how many of these places there is no floor within 0.4 m of `y` */
const bare = (w, places, y) => w.p.evaluate(([all, h]) => { const ph = window.one.game.hero.place.phys; return all.filter(([x, z]) => { const hit = ph.cast(x, h + 1, z, 0, -1, 0, 3); return !hit || Math.abs(hit.t - 1) > .4; }); }, [places, y]);
/** the lane, corner by corner */
const WAY = [[128, 71], [133, 75], [149, 75.5], [150, 84], [150, 101], [164, 121], [168, 142], [168, 160], [181, 163], [181, 181], [188, 181]];
const zone = (w) => w.p.evaluate(() => window.one.mmo?.zone ?? '');

export default [
  ['arrive', 150, async (w) => {
    await w.arrives('drowned-market/stop'); await w.wait(2500); const v = await w.is(); w.check('he stands on the ring', Math.abs(v.y - 103) < .5, w.text(v));
    const edges = await w.p.evaluate(() => window.one.game.hero.place.phys.edges?.length ?? -1); w.check('the unseen edges over the railings are in the game', edges > 500, `${edges}`);
  }],
  ['counters', 60, async (w) => { await w.counter(at(16.9, 38.9, RING), out(16.9), 'trader'); await w.counter(at(5.6, 38.9, RING), out(5.6), 'noodles'); }],
  ['rails', 60, async (w) => { for (const deg of [30, 84, 140, -40, -95, -150]) await w.leaps(`the ring's rail at ${deg} degrees`, at(deg, 27.4, RING + .1), out(deg + 180), 101.5); }],
  // round the hall's wall, half a turn, from the ring down into the water
  ['stair', 120, async (w) => {
    await w.put(at(-12, 27, RING), out(-12)); await goes(w, at(-12.2, 23.6, 0)[0], at(-12.2, 23.6, 0)[2]); let lost = 0;
    for (let k = 0; k <= 17; k++) { const [x, , z] = at(-9 + 186.8 * k / 17, 22.6, 0); if (await goes(w, x, z, 1, 6) > 1.8) lost++; }
    const v = await w.is(); w.check('he walks down the stair into the hall', !lost && Math.abs(v.y - 64.2) < .6 && v.hp > 0, `${lost} corners missed, ${w.text(v)}`);
  }],
  ['floor', 60, async (w) => {
    await w.put(at(0, 9, HALL), out(180), 2000); const all = []; for (let deg = 0; deg < 360; deg += 3) for (const r of [3, 6, 9, 18, 20, 22, 24, 26]) { const [x, , z] = at(deg, r, 0); all.push([x, z]); }
    const none = await bare(w, all, 64.2), deep = await w.p.evaluate((q) => { const ph = window.one.game.hero.place.phys; return q.filter(([x, z]) => !ph.cast(x, 69, z, 0, -1, 0, 6)); }, none); w.say(`   ${none.length} of ${all.length} places are higher or lower than the hall's floor`);
    w.check('there is a floor everywhere in the hall', !deep.length, deep.slice(0, 8).map((q) => q.map((n) => n.toFixed(1)).join('/')).join(' ')); let low = Infinity;
    for (const [deg, r] of [[40, 9], [80, 19], [110, 23], [150, 21], [185, 23], [215, 21], [250, 23], [290, 21], [330, 23], [355, 19]]) { await w.put(at(deg, r, HALL), out(deg + 90), 700); const v = await w.is(); low = Math.min(low, v.y); }
    w.check('he falls nowhere through it', low > 63.8, `lowest ${low.toFixed(2)}`);
  }],
  ['lane', 150, async (w) => {
    await w.put([128, LANE, 48], w.SOUTH, 2500); const names = [await zone(w)]; let lost = 0, low = Infinity, high = -Infinity;
    for (const [x, z] of WAY) { if (await goes(w, x, z, .9, 9) > 1.7) lost++; const v = await w.is(), n = await zone(w); low = Math.min(low, v.y); high = Math.max(high, v.y); if (n !== names.at(-1)) names.push(n); }
    w.check('he walks the whole lane to the wall stair', !lost && low > 63.7 && high < 65, `${lost} corners missed, between ${low.toFixed(2)} and ${high.toFixed(2)}, ${w.text(await w.is())}`); w.check("the place's name does not change on the way", names.length === 1, names.join(' > '));
    const all = []; let [x, z] = [128, 48]; for (const [u, v] of WAY) { const n = Math.ceil(Math.hypot(u - x, v - z)); for (let i = 0; i < n; i++) all.push([x + (u - x) * i / n, z + (v - z) * i / n]); [x, z] = [u, v]; } await w.put([150, LANE, 101], w.SOUTH, 1500);
    const none = (await bare(w, all, 64)).filter(([a, b]) => Math.hypot(a - 150, b - 101) < 60); w.check('there is a floor everywhere on it', !none.length, none.slice(0, 8).map((q) => q.map((n) => n.toFixed(1)).join('/')).join(' '));
  }],
  ['finds', 150, async (w) => {
    for (const [what, deg, r, y] of [['passage', -7.6, 40.5, RING], ['yard', -97.5, 39.8, RING], ['shut stair', 132.5, 25.4, RING], ['stair foot', 168, 26.4, HALL], ['pillar', 105, 20.6, HALL], ['flood gate', 61.9, 40.5, HALL]]) await w.find(at(deg, r, y), out(deg), `find: ${what}`);
    await w.find([146.9, LANE, 79.4], out(60), 'find: eel cart'); await w.find([184.2, LANE, 164.5], out(-90), 'find: gap');
    await w.put([150, LANE, 84.5], out(200), 1200); const v = await w.until((q) => q.use, 4); w.check('there is a view to look at in the lane', /Look out/.test(v.use ?? ''), w.text(v));
  }],
  ['cards', 40, async (w) => { await w.put(at(-95.6, 33.4, RING), out(-95.6), 1200); const v = await w.until((q) => /cards/.test(q.use ?? ''), 5); if (!w.check('he can sit down to the cards', /cards/.test(v.use ?? ''), w.text(v))) return; await w.key('KeyE'); await w.wait(2500); w.say('   it says:', await w.words()); await w.key('Escape'); await w.wait(800); const a = await w.is(); await goes(w, at(-95.6, 29, 0)[0], at(-95.6, 29, 0)[2], .8, 5); const b = await w.is(); w.check('and he gets up again', Math.hypot(a.x - b.x, a.z - b.z) > 2, w.text(b)); }],
  // he stands under an iron, looks up at it and throws his line
  ['irons', 60, async (w) => {
    for (const [what, deg, high] of [['low roof', 28.1, 4.2], ['camp roof', 61.9, 7.2], ['far roof', -129.4, 10.2]]) {
      await w.put(at(deg, 26.6, RING), out(deg), 700); await w.p.evaluate((up) => { window.one.game.cam.pitch = Math.atan2(up, 6); }, high); await w.wait(500); await w.key('KeyQ', 90);
      await w.wait(2600); const v = await w.is(); w.check(`his line takes him up to the ${what}`, v.y > 103 + high - .5 && v.hp > 0, w.text(v));
    }
  }],
  ['again', 90, async (w) => { await w.put(at(0, 9, HALL), out(180), 4000); await w.again('in the hall'); }],
];
