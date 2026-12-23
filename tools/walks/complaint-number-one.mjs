// Complaint Number One, on Dragon Gate Square, by keys and whole, once with each answer: Miss Ngan's desk, the green room and its tap, back to her, down the stair to the Night Market and the rail or
// the fan, up again, the sign on its rope, and she beside her list a week later. By script: the save, where he begins, the way across the square between the two doors and the stair, and the story taken back
// for the second answer. All else is by the keys.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 20, coins: 100 };
const ID = 'complaint-number-one', Y = 250;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero, r = (v) => +v.toFixed(1), t = document.querySelector('.talk-reply'), p = o.playing?.prompt;
  return { at: [r(h.pos.x), r(h.pos.y), r(h.pos.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'first') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, use: o.playing?.use?.()?.word ?? null, holds: p?.text ?? null, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await does?.(v); await w.wait(250); v = await now(w); } return v; };
const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 4 === 3) await w.key('Enter', 60); }); };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
const goes = async (w, what, way, near = .5) => { for (const [i, [x, y, z]] of way.entries()) { await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - y) > 1.6) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, w.text(v)); } return w.check(what, true, w.text(await w.is())); };
const heard = async (w, what, is, secs = 30) => { let t = ''; for (let i = 0; i < secs * 2 && !is.test(t); i++) { await w.wait(300); t = await w.words(900); } return w.check(what, is.test(t), t.slice(0, 300)); };

let there = false;
const back = async (w) => {
  if (!there) { if (!(await w.open())) return false; there = true; }
  await w.p.evaluate((id) => {
    const s = window.one.visit.quests.save; s.over = s.over.filter((x) => x.id !== id && !/^m\d+$/.test(x.id)); for (let i = 1; i <= 20; i++) { s.over.push({ id: `m${i}`, how: 'done' }); delete s.on[`m${i}`]; delete s.past[`m${i}`]; }
    s.flags = s.flags.filter((f) => !f.startsWith(id)); for (const k of Object.keys(s.chose)) if (k.startsWith(`${id}.`)) delete s.chose[k]; delete s.on[id]; delete s.past[id];
    // (whoever has heard a line to its end has heard it for good: the second answer is played by somebody who has not)
    const W = window.one.words; W.enter(null); for (const k of [...W.had.keys()]) if (k.startsWith(`${id}/`)) W.had.delete(k);
  }, ID); return true;
};
/** down the stair to the landing at 244, and up again */
const DOWN = [[12.6, Y, 90.7], [18.2, 247, 90.7], [18.3, 247, 87.2], [13.2, 244, 87.2]], UP = [...DOWN].reverse();
const near = (v, x, z) => Math.hypot(v.at[0] - x, v.at[2] - z) < 2.5 && Math.abs(v.at[1] - Y) < 1;
const out = async (w, what, x, z) => { let v = await until(w, (q) => q.use === 'Go out', 20); if (!w.check(`${what}: he can`, v.use === 'Go out', said(v))) return false; await w.key('KeyE'); v = await until(w, (q) => near(q, x, z), 15); return w.check(what, near(v, x, z), said(v)); };
const enters = async (w, word, what) => { const v = await until(w, (q) => q.use === word, 20); if (!w.check(`${what}: he can`, v.use === word, said(v))) return false; await w.key('KeyE'); await w.wait(3500); return true; };

const plays = (key, what) => async (w) => {
  const oldest = what === 'oldest';
  if (!(await back(w))) return; await w.put([-19.5, Y, 148.8], 0, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('on the square, before the front hall'); const was = await now(w);
  if (!(await goes(w, 'to its door', [[-21.85, Y, 150.4]]))) return; if (!(await enters(w, 'Go in', 'the front hall'))) return;
  let v = await now(w); w.check('she sits at her desk', v.shown.includes('miss-ngan'), said(v)); await goes(w, 'up to the counter', [[-21.9, Y, 154.1]], .4); v = await until(w, (q) => q.use === 'Talk', 10); if (!w.check('one can take a number', v.use === 'Talk', said(v))) return;
  await w.key('KeyE'); v = await hears(w, (q) => q.step === 'tap' && !q.talk); if (!w.check('number one is a tap', v.step === 'tap', said(v))) return;
  await goes(w, 'back to the door', [[-21.85, Y, 152.6]], .4); if (!(await out(w, 'he is out on the square', -21.85, 150.5))) return;
  await w.put([-15.6, Y, 143.6], -90 * Math.PI / 180, 2500); if (!(await goes(w, 'to the door in the west', [[-17.7, Y, 141.7]], .4))) return; v = await now(w); w.check('to stand before it is not enough', v.step === 'tap', said(v)); if (!(await enters(w, 'Knock', 'the green room'))) return;
  v = await now(w); w.check('an old man among his orchids', v.shown.includes('orchid-man'), said(v)); await goes(w, 'up to the tap', [[-21.5, Y, 141.7]], .5); v = await until(w, (q) => q.use === 'Mend the tap', 10); if (!w.check('he can reach for it', v.use === 'Mend the tap', said(v))) return;
  await w.key('KeyE'); await heard(w, 'and is told off', /I.ll complain/, 8); v = await until(w, (q) => q.step === 'back', 30); if (!w.check('it is withdrawn', v.step === 'back', said(v))) return;
  await w.wait(600); await goes(w, 'to the door', [[-19.8, Y, 141.7]], .5); if (!(await out(w, 'he is out of there', -17.7, 141.7))) return;
  await w.put([-19.5, Y, 148.8], 0, 2500); if (!(await goes(w, 'to the front hall again', [[-21.85, Y, 150.4]]))) return; if (!(await enters(w, 'Go in', 'the front hall again'))) return;
  v = await hears(w, (q) => q.asks, 40); if (!w.check('she draws her line, and he is asked', v.asks && v.step === 'first', said(v))) return;
  for (let i = 0; i < 3 && !v.chose; i++) { await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.chose, 3); } if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  const step = oldest ? 'rail' : 'fan', word = oldest ? 'Screw it back' : 'Wind it round'; v = await hears(w, (q) => q.step === step && !q.talk, 30); if (!w.check('down to the stair', v.step === step, said(v))) return;
  await goes(w, 'to the door of the hall', [[-21.85, Y, 152.6]], .5); if (!(await out(w, 'he is out again', -21.85, 150.5))) return;
  await w.put([10.6, Y, 91.4], 90 * Math.PI / 180, 3000); if (!(await goes(w, 'down two flights of the stair', [...DOWN, oldest ? [12.2, 244, 87.2] : [12.3, 244, 90.4]], .5))) return;
  v = await until(w, (q) => q.holds === word, 15); if (!w.check(`one can mend it: ${word}`, v.holds === word && v.shown.includes(oldest ? 'rail-woman' : 'fan-man'), said(v))) return; await holds(w, 'KeyE', oldest ? 4.6 : 6.6);
  await heard(w, 'and hears whose it was', oldest ? /for my mother/ : /on your neck/, 10); v = await until(w, (q) => q.step === 'sign', 30); if (!w.check('the sign is left', v.step === 'sign', said(v))) return;
  if (!(await goes(w, 'up again to the square', [...UP, [11.3, Y, 88]], .5))) return; v = await until(w, (q) => q.holds === 'Haul it up', 15); if (!w.check('it leans on the rail', v.holds === 'Haul it up' && v.shown.includes('miss-ngan'), said(v))) return; await holds(w, 'KeyE', 4.6);
  v = await until(w, (q) => q.talk, 12); w.check('she says how it hangs', v.talk, said(v)); v = await hears(w, (q) => q.done, 40); if (!w.check('it burns', v.done, said(v))) return; await w.wait(800); v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  // a week later
  await w.put([4.5, Y, 90.5], 90 * Math.PI / 180, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again(`on the square, a week later (${what})`); await goes(w, 'over to her list', [[9.6, Y, 91.6], [12, Y, 93.2]], .6); v = await now(w); w.check('she is there', v.shown.includes('miss-ngan'), said(v));
  await heard(w, 'she says how far she is', oldest ? /We had tea/ : /started on the weather/, 25);
};

export default [['oldest', 420, plays('Digit1', 'oldest')], ['worst', 420, plays('Digit2', 'worst')]];
