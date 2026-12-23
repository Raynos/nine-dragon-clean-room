// Let Him Sleep, in The Four Towers, by keys and whole, once with each answer: up the window cleaners' four cradles by the hook, the talk at the small window, in by the kitchen's door, past the two
// before their wall of light, the key, her bag, the bed; then the laundry and its four men, or down past everybody; the goods lift, the pay; and who sits on the front step after the end.
// By script: the save, where he begins, and the story taken back for the second answer. All else is by the keys.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 17, coins: 100 }, brings = ['src/districts/four-towers/cradles.ts', 'src/districts/four-towers/flat.ts'];
const ID = 'let-him-sleep', Y = 330.1;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1), t = document.querySelector('.talk-reply');
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'yat') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, use: o.playing?.use?.()?.word ?? null, men: o.game.fight.foes.filter((m) => m.alive && !m.yielded && m.den === id).length, hp: Math.round(o.game.fight.fighter.hp), xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await does?.(v); await w.wait(250); v = await now(w); } return v; };
/** he hears them out, line by line */
const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 4 === 3) await w.key('Enter', 60); }); };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const uses = async (w, word) => { const v = await until(w, (q) => q.use === word, 8); if (!w.check(`"${word}" is offered`, v.use === word, said(v))) return false; await w.key('KeyE'); await w.wait(500); return true; };
const goes = async (w, what, way, near = .4) => { for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${z.toFixed(1)}; ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };
let O = { x: 0, y: 0, z: 0 }; const flat = (way) => way.map(([x, z]) => [O.x + x, O.z + z]);

let there = false;
const plays = (key, what) => async (w) => {
  if (!there) { if (!(await w.open())) return; there = true; } const { irons, O: o } = await w.p.evaluate(async ([a, b]) => { const c = await import(a), f = await import(b); return { irons: c.irons.map((h) => ({ at: [...h.at], floor: h.floor })), O: { ...f.O } }; }, brings.map((p) => w.brings[p])); O = o;
  await w.p.evaluate((id) => {
    const { quests: q, won, looked } = window.one.visit, s = q.save; looked.save.at = looked.save.at.filter((x) => x !== 'packed-bag'); window.one.visit.rode.clear(); for (let i = 1; i <= 15; i++) { if (!q.done(`m${i}`)) s.over.push({ id: `m${i}`, how: 'done' }); delete s.on[`m${i}`]; } s.on.m16 = 'gardens'; s.past.m16 = ['ridge'];
    s.over = s.over.filter((x) => x.id !== id && !/^m(1[6-9]|20)$/.test(x.id)); s.flags = s.flags.filter((f) => !f.startsWith(id)); for (const k of Object.keys(s.chose)) if (k.startsWith(`${id}.`)) delete s.chose[k]; delete s.on[id]; delete s.past[id]; won.camps = won.camps.filter((x) => x !== 'laundry-guards');
  }, ID);
  await w.put([130.4, Y, -157], w.EAST, 2500); await heals(w); const was = await now(w);
  for (const [i, h] of irons.entries()) {
    let v = {}, takes = null; for (let k = 0; k < 4; k++) {
      // (he turns to the ring and looks up at it: a short step that way, for the hook takes what lies before him or before the lens)
      await w.p.evaluate(([x, y, z]) => { const { hero, cam } = window.one.game, dx = x - hero.pos.x, dz = z - hero.pos.z; cam.yaw = Math.atan2(dx, dz) + Math.PI; cam.pitch = Math.min(.95, Math.atan2(y - hero.pos.y - 1.5, Math.hypot(dx, dz))); }, h.at); await w.key('KeyW', 50); await w.wait(250); takes = await w.p.evaluate(() => window.one.game.hero.hook?.id ?? null);
      await w.key('KeyQ'); v = await w.until((q) => Math.abs(q.y - h.floor) < .4 && q.st === 'move', 4); if (Math.abs(v.y - h.floor) < .4) break; w.say('   the hook did not take him up, it would take', takes, w.text(v));
    }
    if (!w.check(`his hook takes him up to cradle ${i + 1}`, Math.abs(v.y - h.floor) < .4, w.text(v))) return; await w.wait(500);
  }
  if (!(await goes(w, 'along the cradle to the small window', [[135.35, -163.3]], .35))) return; if (!(await uses(w, 'Talk'))) return; let v = await hears(w, (q) => q.step === 'flat'); if (!w.check('she asks him in', v.step === 'flat', said(v))) return;
  if (!(await goes(w, 'to the kitchen\'s door', [[135.35, -160.4]], .35)) || !(await uses(w, 'Climb in'))) return; v = await until(w, (q) => q.at[1] > O.y - 1, 10); await w.wait(1500); if (!w.check('he stands in the flat', v.at[1] > O.y - 1, said(v))) return;
  // the guard before her door: once he is laid down from behind, once he is let go by
  const guard = () => w.p.evaluate(() => { const c = [...window.one.game.extras].find((e) => e.shown?.has?.('corridor-guard')), g = c?.get('corridor-guard'), o = window.one.game.hero.pos; return g ? { x: g.pos.x, z: g.pos.z, north: Math.abs(g.facing) > 1.6, walks: g.walking, far: Math.hypot(g.pos.x - o.x, g.pos.z - o.z), down: g.st.mode === 'down' } : null; });
  if (!(await goes(w, 'behind the two of them, past the loud boards', flat([[3, .8], [3, -2.6], [0, -3.4], [-.05, -5.4], [.6, -6.2]])))) return; let g = await guard(); if (!w.check('a guard walks the corridor', !!g, said(g))) return;
  for (let i = 0; i < 160 && !(g.north && g.walks && g.z < O.z - 7.6); i++) { await w.wait(150); g = await guard(); }
  if (key === 'Digit1') {
    for (let i = 0; i < 30 && !g.down; i++) { if ((await now(w)).use === 'Take him down') { await w.key('KeyE'); await w.wait(400); } else await w.e.walk(g.x - .3, Math.min(O.z - 6.2, g.z + 1), .3, .6, { flat: true }); g = await guard(); } w.check('from behind he lays him down on the carpet', g.down, said(g));
    if (!(await goes(w, 'to her door', flat([[2.1, -9.4], [4.3, -14.6], [4.4, -15.2]])))) return;
  } else {
    // (he waits beside the way until the guard comes back past him, and goes behind his back)
    if (!(await goes(w, 'beside the way', flat([[.4, -7.2]]), .35))) return; for (let i = 0; i < 260 && !(!g.north && g.walks && g.z > O.z - 9.4); i++) { await w.wait(150); g = await guard(); } if (!(await goes(w, 'behind the guard\'s back to her door', flat([[1.7, -9.6], [4.3, -14.6], [4.4, -15.2]])))) return; w.check('he saw nothing', (await now(w)).step === 'flat' && !(await guard()).down);
  }
  if (!(await uses(w, 'Turn the key'))) return;
  v = await hears(w, (q) => q.step === 'bag' && !q.talk); if (!w.check('she shows him in, and tells him', v.step === 'bag', said(v))) return;
  if (!(await goes(w, 'through her room into his', flat([[4.4, -17.4], [4.2, -18.1], [1.5, -18.2], [-.2, -19.2]]), .35)) || !(await uses(w, 'Look under the bed'))) return; v = await hears(w, (q) => q.step === 'yat' && q.asks, 60); if (!w.check('she asks him', v.asks, said(v))) return;
  for (let i = 0; i < 3 && !v.chose; i++) { /* (the answers take no key in their first moment) */ await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.chose, 3); if (!v.chose) w.say('   the answer did not take:', await w.p.evaluate(() => document.querySelector('.talk-reply')?.parentElement?.innerText ?? 'no answers there')); } if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  if (what === 'wake') {
    v = await hears(w, (q) => q.men > 0, 60); if (!w.check('they are in the laundry, and men come through the sheets', v.men > 0 && v.at[1] < O.y - 3, said(v))) return; let lost = 0;
    for (let i = 0; i < 24; i++) { const r = await w.e.fight(8, () => false); v = await now(w); w.say(`   ${(i + 1) * 8} s:`, JSON.stringify({ blows: r.blows, answers: r.answers, low: r.low }), said(v)); if (v.step !== 'laundry') break; if (r.down) { lost++; await w.wait(6000); v = await now(w); w.say('   he lost, and stands at', said(v)); if (v.at[1] < O.y - 8) { await goes(w, 'back to the kitchen\'s door', [[135.35, -160.4]], .35); if (!(await uses(w, 'Climb in'))) return; await w.wait(2500); } } }
    if (!w.check('the four are beaten', v.step === 'lift', `lost ${lost} times, ${said(v)}`)) return;
  } else {
    v = await hears(w, (q) => q.step === 'lift' && !q.talk, 40); if (!(await goes(w, 'back out past the two of them', flat([[1.5, -18.2], [4.2, -18.1], [4.4, -16.4], [2.6, -15]]), .35))) return; v = await hears(w, (q) => q.use === 'Go down with her', 40); if (!(await uses(w, 'Go down with her'))) return;
    v = await until(w, (q) => q.at[1] < O.y - 3, 12); await w.wait(1500); w.check('a floor lower nobody stops them', v.at[1] < O.y - 3 && v.men === 0, said(v));
  }
  if (!(await goes(w, 'through the sheets into the lift', flat([[0, -12], [0, -18.9]]), .4)) || !(await uses(w, 'Pull the lever'))) return;
  v = await hears(w, (q) => q.at[1] < Y + 2, 60); w.check('the lift lets them out on the street', v.at[1] < Y + 2, said(v)); await w.wait(9000); v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`); w.check('and waits for the end', v.step === (what === 'wake' ? 'step' : 'door'), said(v));
  // after the last mission
  await w.p.evaluate(() => { const { quests: q } = window.one.visit, s = q.save; for (let i = 16; i <= 20; i++) { delete s.on[`m${i}`]; s.over.push({ id: `m${i}`, how: 'done' }); } }); await w.put([133.4, Y, -141.4], w.WEST, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again(`after the end (${what})`); await heals(w);
  if (what === 'wake') { await goes(w, 'to the front step', [[133, -148], [133.6, -154]], .5); v = await now(w); w.check('three sit on the front step', ['mui', 'yat', 'nin'].every((x) => v.shown.includes(x)), JSON.stringify(v.shown)); if (!(await uses(w, 'Talk'))) return; v = await hears(w, (q) => q.done, 60); w.check('that is the end of it', v.done, said(v)); return; }
  await goes(w, 'by the front door', [[133, -148], [133.4, -153.6]], .5); v = await hears(w, (q) => q.shown.includes('yat'), 15); w.check('he opens the door', v.shown.includes('yat'), said(v)); v = await hears(w, (q) => !q.shown.includes('yat') && !q.talk, 40); await goes(w, 'and on', [[133, -148], [133.4, -141.4]], .6); v = await until(w, (q) => q.done, 6); w.check('that is the end of it', v.done, said(v));
};
export default [['wake', 520, plays('Digit1', 'wake')], ['sleep', 420, plays('Digit2', 'sleep')]];
