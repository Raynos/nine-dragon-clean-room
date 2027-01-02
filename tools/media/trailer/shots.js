// The takes of the 30 s trailer, in the order of the edit (cuts.json, `trailer-30`; the storyboard: docs/media/trailer/TRAILER-30.md). Injected after
// capture.js, the adapter and stage.js. Each is recorded a little longer than its slot, so that the lens moves already at the cut; the edit's `in` says where it is taken up.
(() => {
  const T = window.TRAILER, PI = Math.PI, W = -PI / 2, E = PI / 2, N = PI;
  /** what every one begins with: nobody strikes, no old stunt goes on, him at `to` and the city round him standing */
  const at = async (M, A, to, o = {}) => { const S = window.STAGE; S.loud(); S.clear(); A.press('jump', false); S.steer(null); M.camFree(); const m = await A.go(to, M, { most: 75, ...o }); A.clear(90); S.quiet(); return m; };
  /** the head of a district before him, and the fight begun */
  const boss = async (M, A, place, id) => { const S = window.STAGE; S.loud(); S.clear(); M.camFree(); return S.boss(M, place, id); };
  const shot = (s) => T.shots.push(s);

  // ------------------------------------------------------------ the city
  shot({
    name: 't30-city', dur: 3.2,
    async setup(M, A, _T, c) {
      const S = window.STAGE; await at(M, A, [-430, 300, 460, 140], { flies: true, still: 30 });
      c.lens = S.move(M, [{ pos: [-612, 352, 528], at: [-4, 232, 6], fov: 43 }, { pos: [-470, 300, 450], at: [0, 252, 0], fov: 44 }], 4.2, { far: 2400, hero: false }); await M.secs(1);
    },
    action(M, A, _T, c) { c.lens.go(); },
  });
  shot({
    name: 't30-dragon', dur: 3.4,
    async setup(M, A, _T, c) {
      const S = window.STAGE; await at(M, A, [13.6, 250.05, 108, 200]); S.alone(2.6); S.dragon.t = 51 + 54 / 1.02;
      c.lens = S.rig(M, (t) => { const p = S.dragon.head.pos, k = S.even(t / 3.6); return { pos: [p.x + S.mix(5.2, 2.5, k), S.mix(251.3, 251.8, k), p.z - S.mix(2.7, 1.5, k)], at: [p.x - 0.5, 252.1, p.z], fov: 50 }; }, { quick: 0.2 }); await M.secs(2.5);
    },
    action(M, A, _T, c) { c.lens.go(); },
  });
  shot({
    name: 't30-market', dur: 3.2,
    async setup(M, A) {
      const S = window.STAGE; await at(M, A, [4.5, 226.05, 88.6, -90]); S.alone(1.6); S.rig(M, () => { const p = S.feet; return { pos: [p[0] - 3.3, p[1] + 1.5, p[2] + 0.9], at: [p[0], p[1] + 1.3, p[2]], fov: 44 }; }, { live: true, quick: 0.1 });
      S.pace = 0.45; S.path([[-14, 88.6]]); await M.secs(1);
    },
  });

  // ------------------------------------------------------------ the play
  shot({
    // the lantern wind: out over the well, head first down into it, and the umbrella open again in the draught; filmed is the second way up
    name: 't30-wind', dur: 3.2,
    async setup(M, A) {
      const S = window.STAGE; await at(M, A, [-10.3, 250.1, 117.6, 110]); const word = () => A.one.playing?.use?.()?.word || '';
      const press = async (re, secs) => { if (!await M.until(() => re.test(word()), secs * 60)) throw new Error('not offered: ' + re); A.one.playing.use().press(); };
      await press(/look out/i, 5); await press(/lantern wind/i, 15); S.play([[3.0, () => S.tap('dodge', 0.1)], [3.62, () => S.tap('jump', 0.15)]]); await M.secs(4.6);
      S.rig(M, (t) => { const p = S.feet, k = S.ease(t / 3.4), w = A.g.hero.facing + S.mix(0.75, 0.3, k), f = S.mix(4.5, 3.9, k); return { pos: [p[0] + Math.sin(w) * f, p[1] + S.mix(1.3, 0.1, k), p[2] + Math.cos(w) * f], at: [p[0], p[1] + 1.55, p[2]], fov: 54 }; }, { live: true, quick: 0.3 }); await M.secs(0.5);
    },
  });
  shot({
    name: 't30-hook', dur: 3.2,
    async setup(M, A) { const S = window.STAGE; await at(M, A, [19.6, 256.6, 97.6, 45], { flies: true }); S.rig(M, () => { const p = S.feet; return { pos: [p[0] + 3.3, p[1] + 1.7, p[2] + 2.4], at: [p[0], p[1] + 1.35, p[2]], fov: 52 }; }, { live: true, quick: 0.22 }); },
    action() { window.STAGE.drop('move', 0); window.STAGE.hooks([[25.6, 267, 104.2], [25.6, 273, 114.2], [25.6, 272.9, 124.1]]); },
  });
  shot({
    name: 't30-train', dur: 3.2, from: 'm2.king.king', stand: [187, 285.05, -3.4],
    async setup(M, A) {
      const S = window.STAGE; S.loud(); S.clear(); const king = () => A.g.fight.foes.filter((f) => f.alive).sort((a, b) => b.maxHp - a.maxHp)[0]; if (!await M.until(king, 2400)) throw new Error('nobody on the roof');
      S.duel(M, king, { side: 1, front: 0.74, far: 3.9, most: 4.8, up: 2.15, low: 0.72, fov: 54, orbit: 0.05 }); await M.secs(1); S.fights({ who: king }); await M.secs(2);
    },
  });
  shot({
    name: 't30-roofs', dur: 4,
    async setup(M, A) {
      const S = window.STAGE; await at(M, A, [189.1, 410.1, -167, 0]); S.rig(M, () => { const p = S.feet; return { pos: [p[0] + 1.5, p[1] + 0.9, p[2] + 3.5], at: [p[0] - 0.1, p[1] + 1.35, p[2]], fov: 52 }; }, { live: true, quick: 0.18 });
    },
    action(M, A) { const S = window.STAGE; S.path([[189.2, -158], [189.6, -148], [190.7, -138], [192, -128], [193.4, -119], [195, -106], [196.6, -101]]); A.press('sprint', true); S.when([[(p) => p.z > -161.6, () => S.tap('jump', 0.12)], [(p) => p.z > -150.9, () => S.tap('jump', 0.14)], [(p) => p.z > -146.6, () => S.tap('dodge')], [(p) => p.z > -131.2, () => S.tap('jump', 0.14)], [(p) => p.z > -126.8, () => S.tap('dodge')], [(p) => p.z > -114.4, () => S.tap('jump', 0.14)]]); },
    after(M, A) { A.press('sprint', false); },
  });
  shot({
    name: 't30-jian', dur: 3.2,
    async setup(M, A, _T, c) {
      const S = window.STAGE; await at(M, A, [126.2, 103.05, 113.8, 90]);
      c.a = S.foe('cleaver_boy', [128.4, 103.05, 113.8], { face: W, level: 1, hold: 1e9, hp: 0.62 }); c.b = S.foe('visor_blade', [131.6, 103.05, 112.6], { face: W, level: 1, hold: 1e9 });
      S.duel(M, () => c.a, { side: -1, far: 2.7, most: 2.9, up: 1.5, orbit: -0.06, room: { at: [126, 113.8], face: 0, aside: [-20, 20], ahead: [-4, 2.3] } }); await M.secs(0.6);
    },
    action(M, A, _T, c) { const S = window.STAGE; S.play([[0.2, () => S.strike(c.a, 'chop', 0.8)], [0.9, () => S.tap('parry')], [1.35, () => S.tap('attack')], [1.75, () => S.tap('attack')], [2.1, () => S.tap('heavy')]]); },
  });
  shot({
    name: 't30-iron', dur: 3.6,
    async setup(M, A, _T, c) {
      const S = window.STAGE; await at(M, A, [-162.7, 64.05, 229.3, 220]); c.f = await S.flower(M);
      c.lens = S.move(M, [{ pos: [-165.5, 64.8, 233], at: [-161, 67.1, 225.4], fov: 60 }, { pos: [-165.1, 65.05, 232.4], at: [-160.9, 66.9, 225.4], fov: 60 }], 3.8); await M.secs(1); c.f.next(0.75);
    },
    action(M, A, _T, c) { const S = window.STAGE; c.lens.go(); S.pace = 0.4; S.path([[-164.2, 231.2]]); },
  });
  shot({
    name: 't30-dive', dur: 4.4,
    async setup(M, A) {
      const S = window.STAGE; await at(M, A, [-52, 326, 62, 180], { flies: true, still: 30 });
      S.rig(M, (t) => { const p = S.feet, k = S.ease(t / 4); const o = [p[0] + 0.7, p[1] + S.mix(3.9, 3.1, k), p[2] + 1.3]; return { pos: o, at: [o[0] - 2.4, o[1] - 30, o[2] - 9.4], fov: 70, roll: S.mix(-0.1, 0.28, k) }; }, { live: true, quick: 0.6, far: 2400 }); await M.secs(1);
    },
    action() { window.STAGE.drop('dive', 20); },
  });

  // ------------------------------------------------------------ the heads of the districts
  const head = (o, place, id) => shot({
    ...o, dur: o.dur ?? 5,
    async setup(M, A, _T, c) {
      const S = window.STAGE, f = await boss(M, A, place, id), m = A.g.marks[`${place}/${id}`]; c.f = f; if (o.hp) f.hp = f.maxHp * o.hp;
      S.duel(M, () => f, { side: 1, ...o.lens, ...(o.room ? { room: { at: [m.at.x, m.at.z], face: m.facing, ...o.room } } : {}) }); await M.secs(0.3); S.fights({ who: () => f, ...o.fights }); await M.secs(o.wait ?? 1);
    },
  });
  head({ name: 't30-szeto', lens: { front: 1.15 }, room: { aside: [-1.9, 1.9], ahead: [-1.2, 18] } }, 'sparrow-town', 'szeto');
  head({ name: 't30-tsui', lens: { far: 2.7 } }, 'goodnight-bridge', 'tsui');
  head({ name: 't30-tsang', lens: { far: 3.2, most: 3.4, up: 2, low: 0.9 }, fights: { reach: 1.7 } }, 'station-road', 'tsang');
  head({ name: 't30-luk', lens: { far: 3.1 } }, 'west-market', 'luk');

  shot({
    // the game's own film on the roof of the cable car, and its own two lenses
    name: 't30-catch', dur: 3.2, from: 'm1.ten.ho',
    async setup(M, A) {
      const S = window.STAGE; S.loud(); S.clear(); M.camFree(); const eye = () => { const c = A.g.camera.position; return [c.x, c.y, c.z]; }; let near = false, was = eye();
      // (taken up where the film goes from the two of them to the whole rail: the lens stands near, and then leaps away)
      if (!await M.until(() => { const e = eye(), h = A.g.hero.pos, leap = Math.hypot(...e.map((v, i) => v - was[i])); was = e; if (near && leap > 1.5) return true; near = Math.hypot(e[0] - h.x, e[1] - h.y - 1.4, e[2] - h.z) < 3.2; return false; }, 2400)) throw new Error('the film goes on without it');
    },
  });
  shot({
    name: 't30-zhen', dur: 5, from: 'm1.zhen.fight',
    async setup(M, A) {
      const S = window.STAGE; S.loud(); S.clear(); const her = () => A.g.fight.foes.find((f) => f.alive); if (!await M.until(her, 2400)) throw new Error('nobody on the roof');
      S.duel(M, her, { side: 1, far: 2.2, up: 1.5, low: 1.25, fov: 40 }); await M.secs(1); S.fights({ who: her }); await M.secs(1);
    },
  });
})();
