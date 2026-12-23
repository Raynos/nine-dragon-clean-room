// The Other Uncle, before the New Tower and in the sunken court, by keys and whole, once with each answer: the gold jacket on the bridge, nine times something in the crowd, the talk at the rail, the
// old people up the steps, the last one on his back over the cart to the porch; reloads, and who is there a week later, in the court or at Station Road's noodle cart.
// By script: the save, where he begins, and the story taken back for the second answer. All else is by the keys.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 19, coins: 100 };
// (the court is open for this walk also before it is there for everybody)
export const reads = [['src/districts/sunken-court/card.ts', "to: 'new-tower' }],\n  spots", "to: 'new-tower' }], open: true,\n  spots"]];
const ID = 'the-other-uncle', Y = 250.09, MID = 61;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1), t = document.querySelector('.talk-reply'), p = o.playing?.prompt;
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'voice') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, use: o.playing?.use?.()?.word ?? null, holds: p?.hold ? p.text : null, back: o.game.hero.people?.length ?? 0, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await does?.(v); await w.wait(250); v = await now(w); } return v; };
const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 4 === 3) await w.key('Enter', 60); }); };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
const goes = async (w, what, way, near = .4) => { for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${z.toFixed(1)}; ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };

let there = false;
const plays = (key, what) => async (w) => {
  if (!there) { if (!(await w.open())) return; there = true; }
  await w.p.evaluate((id) => { const s = window.one.visit.quests.save; for (let i = 1; i <= 18; i++) { if (!s.over.some((x) => x.id === `m${i}`)) s.over.push({ id: `m${i}`, how: 'done' }); delete s.on[`m${i}`]; } s.on.m19 = 'studio'; s.past.m19 = ['studio']; s.over = s.over.filter((x) => x.id !== id && !/^m(19|20)$/.test(x.id)); s.flags = s.flags.filter((f) => !f.startsWith(id)); for (const k of Object.keys(s.chose)) if (k.startsWith(`${id}.`)) delete s.chose[k]; delete s.on[id]; delete s.past[id]; }, ID);
  await w.put([37, Y, 151], w.EAST, 1500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('before the bridge'); const was = await now(w);
  if (!(await goes(w, 'up to the gold jacket', [[42, 148], [45.6, 145], [46.4, 143.7]], .7))) return; let v = await hears(w, (q) => q.step === 'crowd' && !q.talk, 60); if (!w.check('Mr Tai is heard', v.step === 'crowd', said(v))) return;
  // through them: W, and E whenever something comes
  const did = {}; let walks = false; const w8 = async (on) => { if (on === walks) return; walks = on; await (on ? w.p.keyboard.down('KeyW') : w.p.keyboard.up('KeyW')); };
  for (let i = 0; i < 900 && v.step === 'crowd'; i++) {
    const word = v.holds ?? v.use; if (word) { await w8(false); did[word] = (did[word] ?? 0) + 1; if (v.holds) await holds(w, 'KeyE', 1.7); else await w.key('KeyE'); } else { await w.p.evaluate(() => { const g = window.one.game, h = g.hero.pos; g.cam.yaw = Math.atan2(-4, h.z - 143.6); }); await w8(true); } await w.wait(150); v = await now(w);
  }
  await w8(false); if (!w.check('he brings him through the crowd', v.step === 'court', `${said(did)}, ${said(v)}`)) return; w.check('and hurts nobody', did['Lift it off'] >= 3 && did['Give it back'] >= 3, said(did));
  if (!(await goes(w, 'to the rail by the stair', [[66.4, 144.4], [62.6, 145.4]], .5))) return; v = await hears(w, (q) => q.asks, 60); if (!w.check('they talk at the rail', v.asks, said(v))) return;
  for (let i = 0; i < 3 && !v.chose; i++) { await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.chose, 3); } if (!w.check(`his answer is kept: ${what}`, v.chose === what && v.step === 'porch', said(v))) return;
  v = await until(w, (q) => !q.talk, 20); await w.wait(9000); if (!(await goes(w, 'down the nine steps', [[MID, 146.2], [MID, 149], [MID, 151.5], [62.2, 151.7]], .35))) return; w.check('he stands in the water below', (await now(w)).at[1] < Y - 1.2, said(await now(w)));
  v = await until(w, (q) => q.use === 'Take her on your back', 25); if (!w.check('she can be taken', v.use === 'Take her on your back', said(v))) return; await w.key('KeyE'); await w.wait(2500); v = await now(w); w.check('she is on his back', v.back > 0, said(v)); await w.wait(1500); { const s = await w.p.evaluate(() => { const out = {}; window.one.game.scene.traverse((o) => { if (/the wall gives way|a river on the street/.test(o.name)) out[o.name] = o.visible; }); return out; }); w.check('and the wall of the court gives way', s['the wall gives way'] === true, said(s)); }
  if (!(await goes(w, 'up again, and past the cart', [[MID, 151.5], [MID, 149], [MID, 146], [64, 143.6], [71, 143.2], [76, 143.2]], .5))) return; v = await until(w, (q) => q.done, 12); if (!w.check('she sits with the others on the porch', v.done && v.shown.includes('court-old-woman'), said(v))) return;
  await w.wait(4000); v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`); await w.again(`on the porch (${what})`);
  // after the last mission
  await w.p.evaluate(() => { const s = window.one.visit.quests.save; for (const m of ['m19', 'm20']) { delete s.on[m]; s.over.push({ id: m, how: 'done' }); } });
  if (what === 'shing') { await w.put([MID, Y, 145.8], w.SOUTH, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('a week later, by the stair'); /* (after a reload beside them their bodies are only being made) */ const from = Date.now(); v = await until(w, (q) => q.shown.includes('mr-tai'), 40); w.check('he stands before them in the court again', v.shown.includes('mr-tai') && v.shown.includes('court-old 3'), `${((Date.now() - from) / 1000).toFixed(1)} s after the reload, ${said(v)}`); await goes(w, 'down to him', [[MID, 149], [MID, 151.4]], .5); const t = await w.words(600); w.check('and says goodnight', /Goodnight, Mrs Pang|only meant it/.test(t) || (await until(w, () => false, 4), /Goodnight, Mrs Pang|only meant it/.test(await w.words(900))), t); return; }
  await w.put([174.6, 250.17, 1.6], w.NORTH, 3000); await w.p.evaluate(() => window.one.visit.keep()); await w.again('a week later, on Station Road'); await goes(w, 'to the noodle cart', [[173.4, 3]], .6); v = await now(w); w.check('he sits there with his bowl, and she beside him', v.shown.includes('mr-tai') && v.shown.includes('court-old-woman'), said(v)); let t = ''; for (let i = 0; i < 12 && !/hungry|He can't swim/.test(t); i++) { await w.wait(600); t = await w.words(900); } w.check('and says so', /hungry|He can't swim/.test(t), t.slice(0, 300));
};
export default [['shing', 420, plays('Digit1', 'shing')], ['own', 420, plays('Digit2', 'own')]];
