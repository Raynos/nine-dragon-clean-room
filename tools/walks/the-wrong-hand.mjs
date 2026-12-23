// The Wrong Hand, in the Hanging Village, by the keys and whole, once with each answer: the three lessons on the training deck, the bout with the left hand or
// the last talk, the pay, and who is there a week later. By script: the missions before it are done, where a part begins, and what the lessons' own rules
// call wise (the tap is the street's own button, E; src/side/games/lesson.ts: a person sees the same from Jun's lean, his white knuckles and his eyes). All that he does is done by the keys.
export const save = 'after-mission-6', as = { level: 15, coins: 400 }, url = '?city=city&stories=all', brings = ['src/side/games/lesson.ts'];
const ID = 'the-wrong-hand', DECK = { x: -169.86, y: 362.53, z: -137.4 }, KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1), foe = o.game.fight.foes.find((m) => m.alive && !m.yielded && Math.hypot(m.pos.x + 169.86, m.pos.z + 137.4) < 6);
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'hand') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, line: o.words.line ?? null, use: o.playing?.use?.()?.word ?? null, foe: foe ? `${Math.round(foe.hp)}/${Math.round(foe.maxHp)}` : null, hp: Math.round(o.game.fight.fighter.hp), xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify({ ...v, shown: v.shown.join(' ') }), until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 5 && !yes(v); i++) { await w.wait(200); v = await now(w); } return v; };
const listens = async (w) => { for (let i = 0; i < 40 && (await now(w)).talk; i++) { await w.key('Enter'); await w.wait(400); } };
/** the lesson that runs now tells where it would be wise to stand, and whether to strike; in the deck's own metres, turned a quarter (the-wrong-hand.ts, TURN) */
const watches = (w) => w.p.evaluate(async (at) => { if (window.__lesson !== undefined) return; window.__lesson = null; const { default: kind } = await import(at), its = Object.getPrototypeOf(kind.make({ who: { id: 'x', dress: 'student' }, fault: 'soon', times: 1 })), tick = its.tick; its.tick = function (world) { window.__lesson = { rules: this, at: performance.now() }; return tick.call(this, world); }; }, w.brings[brings[0]]);
const wise = (w) => w.p.evaluate(([x0, y0, z0]) => {
  const l = window.__lesson, h = window.one.game.hero.pos, e = window.one.game.camera.matrixWorld.elements, yaw = Math.atan2(-e[8], -e[10]); if (!l || performance.now() - l.at > 400) return null;
  const S = Math.sin(-Math.PI / 2), C = Math.cos(-Math.PI / 2), x = h.x - x0, z = h.z - z0, him = { x: x * C - z * S, y: h.y - y0, z: x * S + z * C }, r = l.rules, k = r.wise(him), to = k.to && { x: x0 + k.to.x * C + k.to.z * S, z: z0 - k.to.x * S + k.to.z * C };
  return { to, press: !!k.press, yaw, x: h.x, z: h.z, n: r.n, tries: r.tries, over: r.over, fault: r.d.fault };
}, [DECK.x, DECK.y, DECK.z]);
/** he plays the lesson until the story goes on; says how often he was too early or too late */
const lesson = async (w, step, secs = 75) => {
  const held = new Set(), holds = async (want) => { for (const k of KEYS) if (want.has(k) !== held.has(k)) { if (want.has(k)) { held.add(k); await w.p.keyboard.down(k); } else { held.delete(k); await w.p.keyboard.up(k); } } };
  let last = null, struck = 0; for (const end = Date.now() + secs * 1000; Date.now() < end;) {
    const v = await now(w); if (v.step !== step) break; const k = await wise(w); if (!k) { await holds(new Set()); await w.wait(100); continue; } last = k; const want = new Set();
    if (k.to && Math.hypot(k.to.x - k.x, k.to.z - k.z) > 0.25) { const a = Math.atan2(k.to.x - k.x, k.to.z - k.z) - k.yaw, f = Math.cos(a), r = -Math.sin(a); if (f > 0.38) want.add('KeyW'); if (f < -0.38) want.add('KeyS'); if (r > 0.38) want.add('KeyD'); if (r < -0.38) want.add('KeyA'); }
    await holds(want); if (k.press && Date.now() - struck > 500) { struck = Date.now(); await w.key('KeyE', 50); } else await w.wait(40);
  }
  await holds(new Set()); const v = await until(w, (x) => x.step !== step, 4); return w.check(`the lesson "${step}" goes on to its end`, v.step !== step, `${last ? `${last.n} times right, ${last.tries} wrong; ` : 'it never began; '}${said(v)}`);
};
const plays = (what) => async (w) => {
  if ((await w.is()).x === undefined && !(await w.open())) return; await watches(w);
  await w.p.evaluate((id) => { const { quests: q } = window.one.visit; for (let i = 1; i <= 15; i++) { if (!q.done(`m${i}`)) q.save.over.push({ id: `m${i}`, how: 'done' }); delete q.save.on[`m${i}`]; } q.save.over = q.save.over.filter((x) => x.id !== id); for (const k of Object.keys(q.save.chose)) if (k.startsWith(`${id}.`)) delete q.save.chose[k]; delete q.save.on[id]; delete q.save.past[id]; }, ID);
  await w.put([-175.2, 362.6, -139.4], w.SOUTH, 2500); let v = await until(w, (x) => x.shown.includes('jun'), 45); if (!w.check('Jun waits on the deck', v.shown.includes('jun'), said(v))) return; const was = v;
  await w.e.walk(-174.9, DECK.z, 0.35, 6, { flat: true }); await w.e.walk(DECK.x - 0.7, DECK.z + 0.1, 0.5, 8, { flat: true }); v = await until(w, (x) => x.use === 'Talk', 5); if (!w.check('he walks through the rail on to the deck, and can speak to him', v.use === 'Talk', said(v))) return;
  await w.key('KeyE'); await w.wait(1200); w.check('Jun speaks', (await now(w)).talk); await listens(w); v = await until(w, (x) => x.step === 'waits', 8); if (!w.check('the first lesson begins', v.step === 'waits', said(v))) return;
  if (!(await lesson(w, 'waits'))) return; await listens(w); v = await until(w, (x) => x.talk || x.step === 'grip', 12); await listens(w); v = await until(w, (x) => x.step === 'grip', 12); if (!w.check('he has asked where they sleep', v.step === 'grip', said(v))) return;
  if (!(await lesson(w, 'grip'))) return; v = await until(w, (x) => x.talk || x.step === 'watches', 12); await listens(w); v = await until(w, (x) => x.step === 'watches', 12); if (!w.check('and whether it is warm there', v.step === 'watches', said(v))) return;
  if (!(await lesson(w, 'watches'))) return; v = await until(w, (x) => x.talk, 14); if (!w.check('he sits, and speaks of Friday', v.talk && v.step === 'hand', said(v))) return;
  let asked = false; for (let i = 0; i < 50 && !asked; i++) { await w.key('Enter'); await w.wait(400); asked = await w.p.evaluate(() => { const o = window.one; return !!o.words.talking && o.words.line === null; }); } await w.wait(600);
  const key = what === 'left' ? 'Digit1' : 'Digit2'; await w.p.keyboard.down(key); for (let i = 0; i < 100; i++) await w.wait(17); await w.p.keyboard.up(key); await w.wait(800); await listens(w); v = await until(w, (x) => x.chose !== null, 6); if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  if (what === 'left') {
    v = await until(w, (x) => x.foe, 14); w.check('Jun stands there with the sword in his other hand', !!v.foe, said(v));
    for (let i = 0; i < 12; i++) { const r = await w.e.fight(6, () => false); v = await now(w); w.say(`   ${(i + 1) * 6} s:`, JSON.stringify({ blows: r.blows, answers: r.answers, low: r.low, down: r.down }), said(v)); if (v.step !== 'bout') break; }
  } else { v = await until(w, (x) => x.talk || x.done, 14); w.check('they go on until dark, and he thanks him', v.talk || v.done, said(v)); await listens(w); }
  v = await until(w, (x) => x.done, 15); if (!w.check('it is over', v.done, said(v))) return; await w.wait(9000); v = await now(w); w.check('it is paid', v.xp > was.xp, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`); w.check('nobody but him has been hurt or lost', v.hp > 0, said(v));
};
const week = (who, not) => async (w) => {
  if (!(await now(w)).done) { w.check('the story is over', false); return; } await w.put([-175.2, 362.6, -139.4], w.SOUTH, 1500); await w.again('a week later'); let v = await until(w, (x) => x.shown.includes(who), 30); w.check(`a week later ${who} is there, and ${not} is not`, v.shown.includes(who) && !v.shown.includes(not) && !v.shown.includes('jun'), said(v));
  let heard = ''; for (let i = 0; i < 90; i++) { await w.wait(250); const t = await w.p.evaluate(() => [...document.querySelectorAll('[class*=caption], [class*=talk], [class*=say]')].filter((x) => x.getBoundingClientRect().width).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).join(' ')); if (t && !heard.includes(t)) heard += ` | ${t}`; } w.say('   heard:', heard.slice(0, 500)); v = await now(w); w.say('  ', said(v));
};
export default [['untie it', 330, plays('left')], ['a week after that', 110, week('jun-untied', 'jun-senior')], ['right hand', 330, plays('right')], ['a week after this', 110, week('jun-senior', 'jun-untied')]];
