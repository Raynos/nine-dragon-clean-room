// The wash house where men fight for money, by the keys: he pays, stands two waves, takes the purse and goes on being the richer by it; the room opens again with
// all that; then he pays and does not fight, falls, and half the purse is gone. Last, the way out leads to the street.
export const save = 'after-mission-6', as = { level: 11, coins: 200 }, url = '?city=wash-house';

const TABLE = [2.1, 0.05, 2.6], ENTRY = 25;
const board = (w) => w.p.evaluate(() => { const t = document.body.innerText; return { breath: t.match(/Then come [^\n]*/)?.[0] ?? null, purse: Number(t.match(/(\d+) coins in the purse/)?.[1] ?? 0), fights: t.match(/Wave \d+( of \d+)?, \d+ left/)?.[0] ?? null }; });
const pays = async (w) => {
  await w.put(TABLE, 2.5, 1200); const was = await w.until((q) => /Fight for money/.test(q.use ?? ''), 6); if (!w.check('he can fight for money', /Fight for money/.test(was.use ?? ''), w.text(was))) return false;
  await w.key('KeyE'); await w.wait(900); w.say('   it says:', await w.words(300)); await w.press('Go in for 25 coins'); const v = await w.until((q) => q.coins === was.coins - ENTRY, 4); return w.check('it costs him 25 coins', v.coins === was.coins - ENTRY, `${was.coins} to ${v.coins}`);
};
/** until the next breath; he fights with what the screen shows him */
const wave = async (w, n) => {
  const end = Date.now() + 40_000; let b = await board(w); while (!b.fights && Date.now() < end) { await w.wait(200); b = await board(w); } w.say(`   wave ${n}:`, b.fights);
  while (b.fights && Date.now() < end) { const r = await w.e.fight(12); if (r.down) return false; b = await board(w); if (b.fights) { const m = await w.p.evaluate(() => { const g = window.one.game, h = g.hero.pos; return g.fight.foes.filter((q) => q.alive && !q.yielded).map((q) => ({ x: q.pos.x, z: q.pos.z, d: Math.hypot(q.pos.x - h.x, q.pos.z - h.z) })).sort((a, c) => a.d - c.d)[0]; }); if (m && m.d > 3) await w.e.walk(m.x, Math.min(m.z, 14), 2, 4); b = await board(w); } }
  return w.check(`he stands wave ${n}`, !!b.breath, JSON.stringify(b));
};

export default [
  ['won', 110, async (w) => {
    await w.open(); if (!(await pays(w))) return; const { coins } = await w.is(); if (!(await wave(w, 1)) || !(await wave(w, 2))) return;
    const { purse } = await board(w), v = await w.until((q) => /^Take the/.test(q.use ?? ''), 3); w.check('he may take the purse and stop', purse > 0 && /^Take the/.test(v.use ?? ''), `${purse}, ${w.text(v)}`); await w.key('KeyE');
    const now = await w.until((q) => q.coins > coins, 6); await w.wait(1500); w.say('   the result:', await w.words(400)); w.check('the purse is his', now.coins >= coins + purse, `${coins} and ${purse} make ${now.coins}`); await w.press('Leave'); await w.wait(600);
  }],
  ['again', 60, async (w) => { await w.again('in the room', [0, 0.05, 1.7]); }],
  ['falls', 110, async (w) => {
    if (!(await pays(w))) return; const end = Date.now() + 90_000; let t = ''; while (Date.now() < end) { t = await w.words(500); if (/You fell/.test(t)) break; await w.wait(1000); }
    w.say('   the result:', t); const v = await w.until((q) => q.hp > 0, 8); w.check('he fell, and stands again', v.hp > 0 && /You fell/.test(t), w.text(v)); await w.press('Leave'); await w.wait(600);
  }],
  ['out', 60, async (w) => { await w.put([0, 0.05, 0.9], Math.PI, 1000); const v = await w.until((q) => q.use, 5); w.check('at the door he can go to the street', /street/.test(v.use ?? ''), w.text(v)); }],
];
