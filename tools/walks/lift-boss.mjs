// Mrs Yiu on her platform in the Well, for somebody of level 6: he walks over the gangway, talks to her and fights her with real keys, seeing only the screen
// (tools/zone/by-keys.mjs, `eyes`). In the middle of the first fight the page is closed and opened again. She may beat him three times; then he has to win, is
// paid once, and her name is in the save.
export const save = 'after-mission-6', as = { level: 6, coins: 300 };
// (she and her gangway stay shut in the public game until this walk holds)
export const sets = [['src/zone/open/yiu.ts', 'closed: true, ', ''], ['src/districts/the-well/guards.ts', 'GANGWAY = { shut: true,', 'GANGWAY = { shut: false as boolean,']];

/** how it is with her and with him */
const hers = (w) => w.p.evaluate(() => { const o = window.one, f = o.game.fight.foes.find((q) => q.kind.id === 'yiu'), h = o.game.hero.pos, m = f?.mind; return {
  there: !!f, awake: !!f?.awake, x: f?.pos.x, z: f?.pos.z, d: f ? Math.hypot(f.pos.x - h.x, f.pos.z - h.z) : 99, hp: f ? Math.round((100 * f.hp) / f.maxHp) : 0, round: m?.round, phase: m?.phase, won: o.visit.won.heads.includes('yiu'), way: o.game.marks['the-well/yiu-in']?.at, talks: !!window.one.words?.talking }; });
/** she is made only when he is near, so she may not be there yet */
const comes = async (w) => { for (let i = 0; i < 40; i++) { const q = await hers(w); if (q.there) return q; await w.wait(250); } return hers(w); };
/** he goes up to her, presses the key, and hears her out */
const asks = async (w) => {
  const at = await comes(w); if (!w.check('she is there', at.there, JSON.stringify(at))) return false; await w.e.walk(at.x, at.z, 2.2, 14); const v = await w.until((q) => /Yiu/.test(q.use ?? ''), 5); if (!w.check('she can be spoken to', /Yiu/.test(v.use ?? ''), w.text(v))) return false;
  await w.key('KeyE'); for (let i = 0; i < 60; i++) { await w.wait(250); const q = await hers(w); if (q.awake) return true; if (q.talks && i % 4 === 3) await w.key('KeyE'); } return w.check('it begins after the talk', false, JSON.stringify(await hers(w)));
};

export default [
  ['gangway', 120, async (w) => {
    if (!await w.arrives('the-well/stop')) return; const way = await w.p.evaluate(() => { const m = window.one.game.marks['the-well/yiu-in']; return m && { x: m.at.x, y: m.at.y, z: m.at.z, f: m.facing }; }); if (!w.check('there is a way in to her', !!way)) return;
    await w.put([way.x, way.y, way.z], way.f, 2500); const q = await comes(w); if (!w.check('she stands there', q.there, JSON.stringify(q))) return; await w.e.walk(q.x, q.z, 2.4, 16); const v = await hers(w); w.check('he walks over the gangway up to her', v.d < 3.2, `${v.d.toFixed(1)} m, ${w.text(await w.is())}`);
  }],
  ['closed', 150, async (w) => {
    if (!await asks(w)) return; const r = await w.e.fight(9); w.say('   nine seconds', JSON.stringify(r)); const way = (await hers(w)).way; if (r.down) { w.say('   he was beaten in them'); return; }
    await w.again('in the middle of the fight', [way.x, way.y, way.z]); const q = await comes(w); w.check('she stands there again, whole, and waits', q.there && !q.awake && q.hp === 100, JSON.stringify(q));
  }],
  ['fight', 900, async (w) => {
    const was = await w.is(); let won = false, tries = 0;
    for (; tries < 4 && !won; tries++) {
      if (!await asks(w)) return; const r = await w.e.fight(200, undefined); await w.wait(400); const q = await hers(w); won = q.won; w.say(`   try ${tries + 1}`, JSON.stringify({ won, down: r.down, secs: r.secs, blows: r.blows, answers: r.answers, low: r.low, max: r.max, by: r.by, hers: q.hp, round: q.round }));
      if (!won) { await w.wait(6000); if (tries >= 2) w.check('from the third defeat on he reads what he missed', /hook aside|butt of the hook|cable squeals|brake bites/.test(await w.words(6000))); }
    }
    if (!w.check('he beats her in four tries', won, `${tries}`)) return; const v = await w.until((q) => q.coins > was.coins, 8); w.check('he is paid', v.coins > was.coins && (v.xp > was.xp || v.level > was.level), `${was.coins} to ${v.coins} coins`); await w.wait(9000); w.say('   it says:', await w.words(1500));
  }],
  ['after', 90, async (w) => { await w.again('after the win'); const q = await hers(w); w.check('her name is in the save, and she is not back yet', q.won && !q.there, JSON.stringify(q)); }],
];
