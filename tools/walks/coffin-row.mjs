// Coffin Row, for somebody of level 9: by the travel stop, noodles and tea, the crew at the emptied homes and its pay, the cable crew at the road's south end while the first
// one sleeps, a defeat, the race to supper through the three homes, finds, reopening, and leaps at the railings.
export const save = 'after-mission-6', as = { level: 9, coins: 600 }, opens = ['coffin-row'];
/** the two roads */ const LOW = 150.05, HIGH = 158.6, EMPTY = 'coffin-row.emptying', CABLE = 'coffin-row.cable';
const well = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** how many of a gang are awake */ const awake = (w, den) => w.p.evaluate((id) => window.one.game.fight.dens.of(id).filter((m) => m.alive && !m.yielded && m.awake).length, den);
/** up through the homes, [x, z, height, a jump]: src/kit/rooms/homes.ts, in the city */
export const CLIMB = [[-85.06, -92.12, 150], [-86.86, -92.12, 150], [-86.97, -91.58, 150], [-87, -90.78, 150.7, 1], [-87, -90.78, 150.7], [-88.1, -90.81, 152.65, 1], [-87.35, -92.34, 152.65], [-85.55, -92.29, 152.65], [-85.37, -91.53, 152.65], [-84.18, -91.49, 152.65], [-84.15, -92.49, 152.65],
  [-85.44, -92.53, 155.25, 1], [-85.47, -91.53, 155.25], [-83.78, -91.48, 155.25], [-83.9, -90.64, 156.35, 1], [-84.1, -90.64, 156.35], [-85.2, -90.67, 158.44, 1]];
/** A hand on W, A, S and D, which goes by the picture: in the homes the lens looks in from the gorge, and he does not turn it. False: he did not get there */
export const steers = async (w, way, secs) => {
  const down = new Set(), hold = async (keys) => { for (const k of [...down]) if (!keys.has(k)) { down.delete(k); await w.p.keyboard.up(k); } for (const k of keys) if (!down.has(k)) { down.add(k); await w.p.keyboard.down(k); } };
  const end = Date.now() + secs * 1000; let at = 0, turns = 0, from = Date.now(); const took = [];
  while (at < way.length && Date.now() < end) {
    const p = await w.p.evaluate(() => { const { hero: h, cam } = window.one.game; return { x: h.pos.x, y: h.pos.y, z: h.pos.z, on: h.grounded, yaw: cam.look?.yaw ?? cam.yaw }; }), [x, z, y, jump] = way[at], dx = x - p.x, dz = z - p.z, far = Math.hypot(dx, dz); turns++;
    if (p.on && p.y > y - .12 && far < (jump ? .75 : .4)) { at++; turns = 0; took.push(((Date.now() - from) / 1000).toFixed(1)); from = Date.now(); continue; }
    const ahead = -(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / (far || 1), right = (dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / (far || 1), keys = new Set();
    if (far > .15) { if (ahead > .38) keys.add('KeyW'); if (ahead < -.38) keys.add('KeyS'); if (right > .38) keys.add('KeyD'); if (right < -.38) keys.add('KeyA'); } await hold(keys);
    if (jump && p.on && p.y < y - .1 && turns % 7 === 3) await w.key('Space', 60);
    // (at a run he makes .6 m in a tenth of a second: with steps that long he swung to and fro round a point for half a minute)
    if (turns % 25 === 0) w.say(`     ${turns} turns at point ${at + 1}: ${p.x.toFixed(2)}, ${p.z.toFixed(2)}, y ${p.y.toFixed(2)}, ${far.toFixed(2)} m off, yaw ${p.yaw.toFixed(2)}, ${p.on ? 'stands' : 'in the air'}, ${[...keys].join(' ')}`); await w.wait(far < 1.3 ? 34 : 100);
  }
  await hold(new Set()); w.say('   seconds from point to point:', took.join(' ')); if (at < way.length) w.say(`   he is stuck before point ${at + 1} of ${way.length}:`, w.text(await w.is())); return at === way.length;
};

export default [
  ['arrive', 150, (w) => w.arrives('coffin-row/stop')],
  ['noodles', 25, (w) => w.counter([-87.4, LOW, -78.62], w.WEST, 'noodle counter')],
  ['tea', 25, (w) => w.counter([-87.6, HIGH, -79], w.WEST, 'tea counter')],
  ['crew', 130, (w) => w.gang(EMPTY, [-88.4, LOW, -76.5], w.SOUTH, { men: 3 })],
  // the race: up through the homes and along the upper road, by keys
  ['race', 90, async (w) => {
    await well(w); const was = await w.is(); await w.put([-86.6, LOW, -82.8], w.NORTH, 1000); const v = await w.until((q) => q.use === 'Supper upstairs', 6); if (!w.check('he can start the race', v.use === 'Supper upstairs', w.text(v))) return; await w.key('KeyE'); await w.wait(900);
    const t0 = Date.now(); w.check('he gets up through the homes and along to the tea', await steers(w, [[-85.7, -86, 150], [-85, -90, 150], ...CLIMB, [-86.51, -84.95, 158.44], [-87.51, -79.51, 158.44]], 60), w.text(await w.is())); w.say('   by the page\'s clock', ((Date.now() - t0) / 1000).toFixed(1), 's');
    await w.wait(2500); const words = await w.words(3000); w.say('   it says:', words.slice(-700)); w.check('it has his time, and a medal', /seconds\. (Gold|Silver|Bronze) medal/.test(words)); /* (never Escape: with no board there it opens the pause menu, and then the whole walk stands still) */ await w.press('Leave'); await w.wait(600); const is = await w.is(); w.check('the medal is paid', is.coins > was.coins, `${was.coins} to ${is.coins}`);
  }],
  // down the stair in the rock to its mouth, south to the cable crew, and back to the mouth in the middle of the fight: the other crew must sleep on
  ['retreat', 60, async (w) => {
    await well(w); await w.put([-97.23, LOW, -59.71], w.SOUTH, 1500); await w.until((q) => q.men > 0, 40, EMPTY); w.check('at the mouth of the stair both crews sleep', !(await awake(w, CABLE)) && !(await awake(w, EMPTY)), `${await awake(w, CABLE)} and ${await awake(w, EMPTY)} awake`);
    await w.e.walk(-99.6, -54.9, .8, 8, { flat: true }); const up = await w.until(async () => (await awake(w, CABLE)) > 0, 5); w.check('the cable crew wakes', (await awake(w, CABLE)) > 0, w.text(up));
    await w.e.walk(-97.23, -59.71, .8, 8, { flat: true }); await w.wait(3000); const n = (await w.is(EMPTY)).men; w.check('back at the stair, the emptying crew still sleeps', !(await awake(w, EMPTY)), `${n} of them there, ${await awake(w, EMPTY)} awake; ${w.text(await w.is())}`);
  }],
  ['cable', 130, async (w) => { await well(w); await w.gang(CABLE, [-97.45, LOW, -58.43], w.SOUTH, {}); }],
  ['beaten', 90, async (w) => {
    await w.put([-88.4, LOW, -76.5], w.SOUTH, 1000); await w.until((q) => q.men > 0, 60, EMPTY); await w.p.evaluate(() => { window.one.game.fight.fighter.hp = 1; }); await w.e.walk(-91.2, -69, 1, 8, { flat: true }); const v = await w.until((q) => q.hp <= 0, 25); w.check('they beat him', v.hp <= 0, w.text(v));
    const up = await w.until((q) => q.hp > 0 && Math.abs(q.y - 158.54) < 1, 12); w.check('he gets up on the upper road, beside the stop', up.hp > 0 && Math.abs(up.z + 104.6) < 3 && Math.abs(up.y - 158.54) < 1, w.text(up)); await w.wait(3000); const men = await awake(w, EMPTY) + await awake(w, CABLE); w.check('nobody has come after him', !men && (await w.is()).hp > 0, `${men} awake`);
  }],
  ['finds', 60, async (w) => { await well(w); await w.find([-84.9, 158.6, -122.6], w.NORTH, 'chest at the north end'); await w.find([-101.2, LOW, -52.2], w.SOUTH, 'bag behind the cable crew'); }],
  ['again', 90, async (w) => { await w.put([-85.6, HIGH, -96], w.NORTH, 2200); await w.again('on the upper road'); }],
  // through the gap over the climb without a leap, and along the roof behind it to both its ends: its bars hold him (he walked off the end of it, 7 m down)
  ['gap', 90, async (w) => {
    await well(w); await w.p.evaluate(() => { const h = window.one.game.hero, tick = () => { window.low = Math.min(window.low ?? 999, h.pos.y); requestAnimationFrame(tick); }; tick(); });
    for (const [what, x, z] of [['straight on', -80, -91], ['to its south end', -83.7, -97], ['to its north end', -83.7, -86]]) {
      await w.put([-86.5, HIGH, -90.8], w.EAST, 900); await w.p.evaluate(() => { window.low = 999; }); await w.e.walk(-83.9, -90.9, .5, 5, { flat: true, until: async () => (await w.is()).y < 158 }); const on = await w.is();
      await w.e.walk(x, z, .5, 3, { flat: true }); const low = await w.p.evaluate(() => window.low); /* (through the roof's hatch he comes down into the home, whose floor is at 155.24: that is the way he climbs up) */ w.check(`through the gap, on to the roof, and ${what}: its bars hold him`, low < 158 && low > 155, `at the gap ${on.x?.toFixed(1)}, ${on.y?.toFixed(1)}, ${on.z?.toFixed(1)}; lowest ${low.toFixed(1)}; ${w.text(await w.is())}`);
    }
  }],
  ['leaps', 60, async (w) => {
    // (over a railing he may leap in the free city, and falls: nothing unseen holds him there since 24 December)
    await w.leaps('the upper road on to the roof of the climb', [-87.2, HIGH, -91], w.EAST, 156);
    await w.leaps('the shut north end of the lower road', [-85, LOW, -121.4], w.NORTH, 149.5);
  }],
];
