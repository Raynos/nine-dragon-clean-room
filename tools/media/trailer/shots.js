// The trailer's shots, as data, recorded in landscape and portrait. Runs in the
// page after runner.js, the adapter and trailer/capture.js. Each shot is staged
// in setup (not recorded), then action runs while dur seconds are recorded.
// Only the canvas is recorded, so the HUD is never in a frame. Staging is the
// same as the stills (tools/media/shots.js): spawned foes, the hero kept alive,
// held lenses. Heights in lenses are metres above the level's floor.
(() => {
  const T = window.TRAILER;
  const ang = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const ease = (k) => k * k * (3 - 2 * k);
  /** a held lens on `level` moving from p0 to p1 over secs, looking at `at` */
  const move = (M, A, level, p0, p1, at, secs, fov) => {
    const n = Math.max(1, Math.round(secs * 60)), F = A.floorY(level);
    let f = 0;
    M.cam({ pos: () => { const e = ease(Math.min(1, f++ / n)); return [p0[0] + (p1[0] - p0[0]) * e, F + p0[1] + (p1[1] - p0[1]) * e, p0[2] + (p1[2] - p0[2]) * e]; }, at: [at[0], F + at[1], at[2]], fov });
  };
  /** a lens on `level` circling c at radius r and height up, bearing b0 to b1 over secs */
  const orbit = (M, A, level, c, r, up, b0, b1, secs, fov) => {
    const n = Math.max(1, Math.round(secs * 60)), F = A.floorY(level);
    let f = 0;
    M.cam({ pos: () => { const b = b0 + (b1 - b0) * ease(Math.min(1, f++ / n)); return [c[0] + Math.sin(b) * r, F + c[1] + up, c[2] + Math.cos(b) * r]; }, at: [c[0], F + c[1], c[2]], fov });
  };
  const swing = async (M, A, n, gap = 12) => { for (let i = 0; i < n; i++) { await A.tap('attack', M, 3); await M.frames(gap); } };
  /** the hero on `level` at (x, z) facing yaw with weapons in hand and `kinds` in a fan ahead */
  const fight = async (M, A, q, level, x, z, yaw, kinds, o = {}) => {
    A.clear(); A.story(q); A.god(true);
    await A.go(level, x, z, yaw);
    A.arm(o.melee ?? 'jian', o.ranged ?? null, o.draw ?? 'melee');
    const foes = kinds.map((k, i) => {
      const a = yaw + (i - (kinds.length - 1) / 2) * (o.spread ?? 0.55), r = o.r ?? 5;
      return A.spawn(k, x + Math.sin(a) * r, z + Math.cos(a) * r, { engaged: true });
    });
    M.cam({ yaw: yaw + Math.PI + (o.turn ?? 0.45), pitch: o.pitch ?? -0.08, zoom: T.pick(o.zoom ?? 1.3, (o.zoom ?? 1.3) * 1.2) });
    await M.secs(o.wait ?? 0.4);
    return foes;
  };
  /** turn the hero and the camera to the boss (or the dragon's head) */
  const face = (M, A, o = {}) => {
    const g = A.g, p = g.player.pos;
    const t = g.dungeons.fight ? g.dungeons.fight.e.pos : g.dragon.head;
    const yaw = ang(p.x, p.z, t.x, t.z);
    g.player.facing = yaw;
    M.cam({ yaw: yaw + Math.PI + (o.turn ?? 0.2), pitch: o.pitch ?? 0.08, zoom: T.pick(o.zoom ?? 1.3, (o.zoom ?? 1.3) * 1.2) });
  };

  T.shots.push(
    { name: 'stack', dur: 4.5, async setup(M, A) {
      A.clear(); A.story('mq21_pagoda');
      await A.go(9, 0, -36, 0);
      move(M, A, 9, [6, 10, -40], [3, -6, -24], [0, -170, 4], 4.8, T.pick(62, 78));
      await M.secs(0.2);
    } },
    { name: 'square', dur: 4.5, async setup(M, A) {
      A.clear(); A.story('mq02_rats'); A.natural(true);
      await A.go(5, 0, 112, Math.PI);
      orbit(M, A, 5, [0, 2, 112], T.pick(16, 20), 4, 0.7, 0.1, 4.8, T.pick(55, 70));
      await M.secs(0.3);
    } },
    { name: 'market', dur: 4.5, weather: 'downpour', async setup(M, A) {
      A.clear(); A.story('mq05_red_pole'); A.natural(true);
      await A.go(4, 0, -58, Math.PI);
      M.camFree();
      A.stick({ x: 0, y: 1 });
      await M.secs(1);
    }, async after(M, A) { A.stick(null); } },
    { name: 'glide', dur: 4, async setup(M, A) {
      A.clear(); A.story('mq09_dive');
      const yaw = ang(-30, -30, 30, 10);
      await A.go(6, -30, -30, yaw);
      const p = A.g.player;
      p.teleport(-30, p.pos.y + 22, -30, yaw); p.grounded = false; p.vel.set(0, 0, 0);
      await M.frames(2);
      p.startGlide();
      M.cam({ yaw: yaw + Math.PI + 0.4, pitch: -0.12, zoom: T.pick(1.3, 1.5) });
      A.stick({ x: 0, y: 1 });
    }, async after(M, A) { A.stick(null); } },
    { name: 'freefall', dur: 4.5, async setup(M, A) {
      A.clear(); A.story('mq09_dive');
      await A.go(8, 8, 8, 0);
      const p = A.g.player;
      p.teleport(8, A.floorY(8) - 4, 8, 0); p.grounded = false; p.vel.set(0, 0, 0);
      p.startDive();
      M.cam({ yaw: Math.PI, pitch: -0.9, zoom: 1.4 });
      await M.secs(0.6);
    } },
    { name: 'monorail', dur: 4.5, async setup(M, A) {
      A.clear(); A.story('mq12_monorail');
      await A.goTo('station_south', 6, 5, -Math.PI / 2);
      const t = A.g.rides.train; t.s = -70; t.v = 13; t.dwell = 0;
      const f = 14;
      move(M, A, 7, [16, f + 4, 106], [10, f + 3, 103], [-12, f + 1.5, 92], 4.8, T.pick(62, 76));
      await M.secs(0.2);
    } },
    { name: 'jian', dur: 4, async setup(M, A) {
      await fight(M, A, 'mq05_red_pole', 4, 0, -62, Math.PI, ['visor_blade', 'market_tough', 'visor_blade'], { r: 4 });
    }, async action(M, A) { for (let i = 0; i < 2; i++) { await swing(M, A, 3, 12); await A.tap('heavy', M, 3); await M.frames(20); } } },
    { name: 'fireworks', dur: 3.5, async setup(M, A) {
      await fight(M, A, 'mq05_red_pole', 4, 0, -62, Math.PI, ['market_tough', 'market_tough', 'market_tough', 'visor_gunner'], { ranged: 'firework', draw: 'ranged', r: 14, spread: 0.16, turn: 0, pitch: 0 });
    }, async action(M, A) { for (let i = 0; i < 3; i++) { await A.tap('fire', M, 2); await M.secs(1); } } },
    { name: 'chain-bolt', dur: 3.5, weather: 'downpour', async setup(M, A) {
      await fight(M, A, 'mq19_fort', 1, 0, 84, Math.PI, ['drowned_one', 'drowned_one', 'net_drowned'], { ranged: 'crossbow', draw: 'ranged', r: 10, spread: 0.2, turn: 0, pitch: -0.02 });
      A.hold('aim', true);
    }, async action(M, A) { await M.secs(0.8); await A.tap('fire', M, 2); await M.secs(1.2); await A.tap('fire', M, 2); }, async after(M, A) { A.hold('aim', false); } },
    { name: 'abbot', dur: 4.5, async setup(M, A) {
      A.clear(); A.story('mq21_pagoda'); A.god(true);
      const def = { id: 'pagoda', door: 'door_pagoda', place: 'pagoda_roof', name: 'The Server Pagoda', zh: '機塔', rooms: [], level: 8,
        boss: { typeId: 'abbot_of_wires', x: 0, y: 398, z: -7.5, ax: 0, az: 0, r: 12, lines: ['I AM THE PRAYER THAT RUNS FOREVER', 'Every wire in the Stack ends here'] } };
      await A.go(8, 0, 6, Math.PI, { dy: 398 - A.floorY(8), from: 2.5 });
      A.g.rpg.state.flags['used:door_pagoda'] = true;
      A.g.dungeons.startFight(def);
      await M.secs(2.6);
      face(M, A, { zoom: 1.4 });
    }, async action(M, A) { for (let i = 0; i < 3; i++) { face(M, A, { zoom: 1.4 }); await swing(M, A, 3, 12); await A.tap('dodge', M, 2); await M.frames(8); } } },
    { name: 'typhoon', dur: 4, weather: 'typhoon', async setup(M, A) {
      A.clear(); A.story('mq21_pagoda');
      await A.go(9, -36, 34, -Math.PI * 0.75);
      move(M, A, 9, [-30, 15, 30], [-34, 12, 26], [-100, 20, 80], 4.4, T.pick(58, 72));
      await M.secs(0.3);
    } },
    { name: 'dragon', dur: 5.5, async setup(M, A) {
      A.clear(); A.story('mq22_nine_coils'); A.level(20); A.god(true);
      await A.go(9, 0, 10, Math.PI, { dy: 34, from: 2.5 });
      await A.weather('typhoon');
      A.g.dragon.begin(20);
      A.g.musicLock = true;
      await M.secs(2.5);
      face(M, A, { pitch: 0.3, zoom: 1.7 });
      T.pre = () => face(M, A, { pitch: 0.3, zoom: 1.7 });
    }, async after() { T.pre = null; } },
  );
})();
