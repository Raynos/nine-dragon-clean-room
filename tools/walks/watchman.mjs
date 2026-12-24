// Fok on his round in the Black Streets, for somebody of level 12: he goes up to him, talks to him and fights him with real keys, by what a lamp does: puts his
// down and walks away from it, holds his arm up when the shutter squeaks, lights the windows. In the first round the page is closed and opened again. Fok may
// beat him three times; then he has to win, is paid once, and the name is in the save.
export const save = 'after-mission-6', as = { level: 12, coins: 600 }, opens = ['black-streets'];
const D = 'black-streets', WAY = `${D}/fok-in`;

/** how it is with Fok, with the lamps and with him */
const his = (w) => w.p.evaluate((way) => { const o = window.one, f = o.game.fight.foes.find((q) => q.kind.id === 'fok'), h = o.game.hero.pos, m = f?.mind, at = (v) => v && { x: v.x, y: v.y, z: v.z }, in_ = o.game.marks[way]; return {
  there: !!f, awake: !!f?.awake, at: at(f?.pos), d: f ? Math.hypot(f.pos.x - h.x, f.pos.z - h.z) : 99, me: at(h), hp: f ? Math.round((100 * f.hp) / f.maxHp) : 0, round: m?.round, state: m?.state, lit: !!m?.lit, done: !!f?.yielded,
  lamp: m?.lamp ? { ...at(m.lamp.at), burns: m.lamp.burns } : null, burning: at(m?.burning?.at), panes: (m?.panes ?? []).map((q) => at(q.at)), kept: m?.kept?.length ?? 0, down: o.game.fight.fighter.down, won: o.visit.won.heads.includes('fok'), way: in_ && { ...at(in_.at), f: in_.facing }, talks: !!o.words?.talking }; }, WAY);
/** he is made only when he is near, so he may not be there yet */
const comes = async (w) => { for (let i = 0; i < 40; i++) { const q = await his(w); if (q.there) return q; await w.wait(250); } return his(w); };
const asks = async (w) => {
  const { at, there } = await comes(w); if (!w.check('he is there', there)) return false; await w.e.walk(at.x, at.z, 2.2, 16); const v = await w.until((q) => /Fok/.test(q.use ?? ''), 5); if (!w.check('he can be spoken to', /Fok/.test(v.use ?? ''), w.text(v))) return false;
  await w.key('KeyE'); for (let i = 0; i < 60; i++) { await w.wait(250); const q = await his(w); if (q.awake) return true; if (q.talks && i % 4 === 3) await w.key('KeyE'); } return w.check('it begins after the talk', false, JSON.stringify(await his(w)));
};
/** he stands and answers what is announced, until `yes` */
const guards = async (w, yes, secs) => {
  const end = Date.now() + secs * 1000; let seen = null, held = false, q = await his(w);
  while (Date.now() < end && !q.down && !q.done && !yes(q)) {
    await w.wait(16); const s = await w.e.see(), g = s?.signs.sort((a, b) => b.k - a.k)[0]; if (!g || (seen && g.k < seen.k - 0.15)) seen = null; if (held && !g) { held = false; await w.p.keyboard.up('KeyX'); }
    if (g) { const first = !seen; seen = { k: g.k, done: !first && seen.done }; if (!seen.done && g.k > (/hold/i.test(g.word) ? 0.6 : 0.84)) { seen.done = true; if (/hold/i.test(g.word)) { held = true; await w.p.keyboard.down('KeyX'); } else await w.key(/jump/i.test(g.word) ? 'Space' : 'KeyX', 80); } }
    if (s && q.at) { const a = Math.atan2(-(q.at.x - s.x), -(q.at.z - s.z)) - s.yaw; await w.e.turn(Math.atan2(Math.sin(a), Math.cos(a))); } q = await his(w);
  }
  if (held) await w.p.keyboard.up('KeyX'); return q;
};
/** while he stands in some light: up to him, and cut */
const cuts = async (w) => { let q = await his(w); for (let i = 0; i < 10 && q.lit && !q.done && !q.down; i++) { await w.e.fight(0.7); q = await his(w); } };
/** 5 m away from a light, along the street; and where a house stands in that way, the other way, as anybody would: beside it Fok never comes */
const leaves = async (w, from, q) => {
  const ends = [q.way, { x: 2 * from.x - q.way.x, z: 2 * from.z - q.way.z }], far = (p) => Math.hypot(p.x - from.x, p.z - from.z);
  for (const to of ends.sort((a, b) => Math.hypot(a.x - q.me.x, a.z - q.me.z) - Math.hypot(b.x - q.me.x, b.z - q.me.z))) {
    const k = 5 / (far(to) || 1); await w.e.walk(from.x + (to.x - from.x) * k, from.z + (to.z - from.z) * k, 0.8, 5, { flat: true }); if (far((await his(w)).me) > 2.6) return;
  }
};
const duel = async (w, secs, { round = 9 } = {}) => {
  const c = Date.now(), says = [], panes = []; let q = await his(w), was = 0, kept = 0;
  // (a walk's clock stands still unless somebody waits)
  while (Date.now() - c < secs * 1000) {
    await w.wait(60); q = await his(w); if (q.down || q.done || q.won || q.round > round) break; if (q.round !== was) { was = q.round; says.push(`${was}: ${((Date.now() - c) / 1000).toFixed(0)} s`); }
    // (what each lit window came to: he let it burn, or turned it down again)
    if (q.kept > kept) { kept = q.kept; panes.push(`stays ${((Date.now() - c) / 1000).toFixed(0)} s`); }
    if (q.lit) { await cuts(w); continue; }
    if (q.round === 1) { if (!q.lamp) { await w.key('KeyE'); await w.wait(250); q = await his(w); if (!q.lamp) continue; } if (!q.lamp.burns) { await w.e.walk(q.lamp.x, q.lamp.z, 0.7, 6, { flat: true }); continue; } await leaves(w, q.lamp, q); await guards(w, (v) => v.lit || !v.lamp?.burns, 10); }
    else if (q.round === 2) { if (q.d > 4.4) await w.e.walk(q.at.x, q.at.z, 3.6, 4, { flat: true }); await guards(w, (v) => v.lit || v.round > 2, 6); }
    else if (q.burning) { await leaves(w, q.burning, q); await guards(w, (v) => v.lit || !v.burning, 10); }
    else { const p = q.panes.sort((a, b) => Math.hypot(a.x - q.me.x, a.z - q.me.z) - Math.hypot(b.x - q.me.x, b.z - q.me.z))[0]; if (!p) { await guards(w, (v) => v.panes.length > 0, 2); continue; } await w.e.walk(p.x, p.z, 0.8, 7, { flat: true }); await w.p.keyboard.down('KeyE'); await w.wait(900); await w.p.keyboard.up('KeyE'); panes.push(`${(await his(w)).burning ? 'lit' : 'not lit'} ${((Date.now() - c) / 1000).toFixed(0)} s, his ${q.hp}%`); }
  }
  await w.e.free(); q = await his(w); return { won: q.won || q.done, down: q.down, secs: +((Date.now() - c) / 1000).toFixed(1), rounds: says, panes, his: q.hp, kept: q.kept };
};

export default [
  ['street', 150, async (w) => {
    if (!await w.arrives(`${D}/stop`)) return; const { way } = await his(w); if (!w.check('there is a way in to him', !!way)) return;
    await w.put([way.x, way.y, way.z], way.f, 2500); const q = await comes(w); if (!w.check('he stands there', q.there, JSON.stringify(q))) return; await w.e.walk(q.at.x, q.at.z, 2.4, 16); const v = await his(w); w.check('he walks up to him', v.d < 3.2, `${v.d.toFixed(1)} m, ${w.text(await w.is())}`);
  }],
  ['closed', 150, async (w) => {
    if (!await asks(w)) return; const r = await duel(w, 12, { round: 1 }), { way } = await his(w); w.say('   twelve seconds', JSON.stringify(r)); if (r.down) { w.say('   he was beaten in them'); return; }
    await w.again('in the middle of the fight', [way.x, way.y, way.z]); const q = await comes(w); w.check('he stands there again, whole, and waits', q.there && !q.awake && q.hp === 100, JSON.stringify(q));
  }],
  ['fight', 1100, async (w) => {
    const was = await w.is(); let won = false, tries = 0;
    for (; tries < 4 && !won; tries++) {
      if (!await asks(w)) return; const r = await duel(w, 260); won = r.won; w.say(`   try ${tries + 1}`, JSON.stringify(r));
      if (!won) { /* (his time was over and the fight is not: he walks off, and Fok goes back) */ if (!r.down) { const { way } = await his(w); await w.put([way.x, way.y, way.z], way.f, 15_000); } await w.wait(6000); if (tries >= 2) w.check('from the third defeat on he reads what he missed', /Parry his stave|Jump over the low|shutter squeaks/.test(await w.words(6000))); }
    }
    if (!w.check('he beats him in four tries', won, `${tries}`)) return; const v = await w.until((q) => q.coins > was.coins, 8); w.check('he is paid', v.coins > was.coins && (v.xp > was.xp || v.level > was.level), `${was.coins} to ${v.coins} coins`); await w.wait(9000); w.say('   it says:', await w.words(1500));
  }],
  ['after', 90, async (w) => { await w.again('after the win'); const q = await his(w); w.check('his name is in the save, and he is not back yet', q.won && !q.there, JSON.stringify(q)); }],
];
