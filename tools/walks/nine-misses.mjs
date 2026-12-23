// Nine Misses, on the Kite Roofs, by keys and whole, once with each answer: the shot into the post by the travel stop, up to the clock's roof by the hook, three roofs from chimney to chimney
// between the two rifles, the old man's rifle, the answer, the barrel; what there is a week later, and that it is over in time.
// By script: the save, where he begins, and the story taken back for the second answer. All else is by the keys. When she has shot is read from the page, for a player sees it.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 18, coins: 100 };
const ID = 'nine-misses', STREET = 395.1, ROOF = 404.3, HOOK = [174.5, 405.55, -155.5];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero, r = (v) => +v.toFixed(1), t = document.querySelector('.talk-reply'), p = o.playing?.prompt, cast = [...o.game.extras].find((e) => e.all?.get?.('ngais-teacher')), f = o.game.fight.fighter;
  return { at: [r(h.pos.x), r(h.pos.y), r(h.pos.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'rifle') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), wipes: cast?.all.get('ngais-teacher').bears === 'shows', talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, use: o.playing?.use?.()?.word ?? null, holds: p?.text ?? null, hp: f.hp, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 5 && !yes(v); i++) { await does?.(v); await w.wait(200); v = await now(w); } return v; };
const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 5 === 4) await w.key('Enter', 60); }); };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
const goes = async (w, what, way, near = .5) => { for (const [i, [x, y, z]] of way.entries()) { await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - y) > 1.6) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, w.text(v)); } return w.check(what, true, w.text(await w.is())); };
const heard = async (w, what, is, secs = 30) => { let t = ''; for (let i = 0; i < secs * 2 && !is.test(t); i++) { await w.wait(300); t = await w.words(900); } return w.check(what, is.test(t), t.slice(0, 300)); };
/** from cover to cover, over the two planks */
const LEGS = [[[180.6, -155.4], [182.2, -152.6], [185.6, -152.6], [186.1, -156.1]], [[186.1, -154.2], [190.9, -154.2], [191, -153.5]], [[191, -155.6], [192.9, -156.4], [196.1, -156.4], [195.9, -153.6], [197.3, -153.75]], [[199.1, -153.9], [199.3, -156.6], [198.4, -158.6], [198.6, -160.5], [198.95, -161.9]]];
const ENDS = [[180.5, -157.1], ...LEGS.map((l) => l.at(-1))];
const up = async (w) => {
  if (!(await goes(w, 'under the iron of the first house', [[172.6, STREET, -155.5]], .4))) return false; let v = {};
  for (let i = 0; i < 5; i++) { await w.p.evaluate(([x, y, z]) => { const { hero, cam } = window.one.game, dx = x - hero.pos.x, dz = z - hero.pos.z; cam.yaw = Math.atan2(dx, dz) + Math.PI; cam.pitch = Math.min(.95, Math.atan2(y - hero.pos.y - 1.5, Math.hypot(dx, dz))); }, HOOK); await w.key('KeyW', 50); await w.wait(250); await w.key('KeyQ'); v = await w.until((q) => Math.abs(q.y - ROOF) < .5 && q.st === 'move', 4); if (Math.abs(v.y - ROOF) < .5) break; w.say('   the hook did not take him up', w.text(v)); }
  return w.check('his hook takes him up to the clock', Math.abs(v.y - ROOF) < .5, w.text(v));
};
let there = false;
const back = async (w, over, chose = null) => {
  if (!there) { if (!(await w.open())) return false; there = true; }
  await w.p.evaluate(([id, n, rifle]) => { const s = window.one.visit.quests.save; s.over = s.over.filter((x) => x.id !== id && !/^m\d+$/.test(x.id)); for (let i = 1; i <= n; i++) s.over.push({ id: `m${i}`, how: 'done' }); for (let i = 1; i <= 20; i++) { delete s.on[`m${i}`]; delete s.past[`m${i}`]; } for (const k of Object.keys(s.chose)) if (k.startsWith(`${id}.`)) delete s.chose[k]; delete s.on[id]; delete s.past[id]; if (rifle) { s.over.push({ id, how: 'done' }); s.chose[`${id}.rifle`] = rifle; } }, [ID, over, chose]); return true;
};
const plays = (key, what) => async (w) => {
  if (!(await back(w, 17))) return; await w.put([169.6, STREET, -166], 0, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('on the street, before the stop'); const was = await now(w); w.check('nobody has shot yet', was.use !== 'Read the note' && !was.step, said(was));
  if (!(await goes(w, 'along to the post', [[170.6, STREET, -163], [171.6, STREET, -160.6]]))) return; let v = await until(w, (q) => q.use === 'Read the note', 12); if (!w.check('a bullet has gone into the post', v.use === 'Read the note', said(v))) return;
  await w.key('KeyE'); v = await until(w, (q) => !!q.step, 5); if (!w.check('it is his', v.step === 'rings', said(v))) return; if (!(await up(w))) return;
  await goes(w, 'over to the tank', [[178.4, ROOF, -155.6], [180.3, ROOF, -157]]); v = await until(w, (q) => q.talk || q.use === 'Talk' || q.step === 'blanket', 8); if (v.use === 'Talk' && !v.talk) { w.say('   she waits for him to speak', said(v)); await w.key('KeyE'); }
  v = await hears(w, (q) => q.step === 'blanket' && !q.talk, 60); if (!w.check('she tells him from beside the tank', v.step === 'blanket' && v.shown.includes('ngai'), said(v))) return;
  // by the clock of her shots; whoever is hit is put back behind the last chimney, and tries again
  let tries = 0, low = v.hp; for (; tries < 12 && (v = await now(w)).step === 'blanket'; tries++) {
    const at = ENDS.map(([x, z], i) => [Math.hypot(v.at[0] - x, v.at[2] - z), i]).sort((a, b) => a[0] - b[0])[0], leg = LEGS[at[1]] ?? LEGS.at(-1).slice(-1); if (at[0] > .8) await w.e.walk(...ENDS[at[1]], .4, 5, { flat: true });
    await until(w, (q) => !q.wipes, 6); const c = await until(w, (q) => q.wipes, 20); if (!c.wipes) break; for (const [x, z] of leg) { await w.e.walk(x, z, .4, 4, { flat: true }); const u = await now(w); low = Math.min(low, u.hp); if (u.step !== 'blanket' || Math.hypot(u.at[0] - x, u.at[2] - z) > 1.6) break; }
  }
  if (!w.check(`three roofs between two rifles, in ${tries} runs`, v.step === 'teacher' || v.step === 'rifle', `${said(v)}, lowest hp ${low}`)) return;
  // (the second time in one save the old man counts as beaten already, and they speak at once: nobody else plays it twice)
  if (v.step === 'teacher') { await goes(w, 'round the blanket', [[199.4, ROOF, -161.9]]); v = await until(w, (q) => q.use === 'Take his rifle', 10); if (!w.check('he has nothing left to aim with', v.use === 'Take his rifle', said(v))) return; await w.key('KeyE'); }
  v = await hears(w, (q) => q.asks, 60); if (!w.check('they ask him', v.asks && v.step === 'rifle', said(v))) return; for (let i = 0; i < 3 && !v.chose; i++) { await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.chose, 3); } if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  if (what === 'break') { v = await until(w, (q) => !q.talk && q.holds === 'Hold the barrel', 20); await heard(w, 'hold that end', /Hold that end/, 8); if (!w.check('he can hold the barrel', v.holds === 'Hold the barrel', said(v))) return; await holds(w, 'KeyE', 3.6); v = await until(w, (q) => q.done, 12); if (!w.check('the bolt goes down the gutter', v.done, said(v))) return; await heard(w, 'she looks without it', /what she's got/, 15); }
  else { v = await until(w, (q) => q.done, 20); if (!w.check('she keeps it', v.done, said(v))) return; await heard(w, 'a window has gone on', /They can see us/, 12); await heard(w, 'and her teacher', /Not one tile moved/, 15); }
  v = await until(w, (q) => !q.shown.includes('ngai'), 20); w.check('she has gone, and he sits there', !v.shown.includes('ngai') && v.shown.includes('ngais-teacher'), said(v)); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  // a week later
  if (what === 'break') { await w.put([170.6, STREET, -152], 0, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('a week later, on the street'); await goes(w, 'along to the oranges', [[171, STREET, -147.4]]); await heard(w, 'nobody has looked at her', /Nobody's looked at me/, 20); }
  else { await w.put([170.6, STREET, -153], 0, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('a week later, on the street'); if (!(await up(w))) return; await goes(w, 'round the clock to its small window', [[178.6, ROOF, -156.6]]); /* (what lies on its sill is a written sign, seen and never said: a picture shows it) */ }
};
/** whoever comes too late: no shot, nobody on the roofs, a rifle without its bolt */
const late = async (w) => { if (!(await back(w, 19))) return; await w.put([169.6, STREET, -166], 0, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('too late'); await goes(w, 'past where the post would be', [[170.6, STREET, -163], [171.6, STREET, -160.6]]); await w.wait(2500); const v = await now(w); w.check('nobody shoots at him', v.use !== 'Read the note' && !v.step && !v.shown.includes('ngai'), said(v)); };

export default [['break', 420, plays('Digit1', 'break')], ['keep', 420, plays('Digit2', 'keep')], ['late', 120, late]];
