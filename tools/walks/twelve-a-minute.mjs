// Twelve a Minute, on the stair up to the Kite Roofs, by keys and whole, once with each answer: the sheet of paper, three storeys up to the door with the notes on it, the flat, six squeezes and one
// too soon, the knocking; the open door and whoever takes the bag; or the door left shut, the clinic's last bed, and the battery up three storeys in his arms. What there is a week later, and that it is over in time.
// By script: the save, where he begins, the way to the White Wards and back, and the story taken back for the second answer. All else is by the keys.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 18, coins: 100 };
const ID = 'twelve-a-minute', HIS = 362.55, HERS = 378.8, STOREY = 65 / 12;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero, r = (v) => +v.toFixed(1), t = document.querySelector('.talk-reply'), p = o.playing?.prompt;
  return { at: [r(h.pos.x), r(h.pos.y), r(h.pos.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'door') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, use: o.playing?.use?.()?.word ?? null, holds: p?.text ?? null, arms: h.how ?? null, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await does?.(v); await w.wait(250); v = await now(w); } return v; };
const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 4 === 3) await w.key('Enter', 60); }); };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
const goes = async (w, what, way, near = .5) => { for (const [i, [x, y, z]] of way.entries()) { await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - y) > 1.6) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, w.text(v)); } return w.check(what, true, w.text(await w.is())); };
const heard = async (w, what, is, secs = 30) => { let t = ''; for (let i = 0; i < secs * 2 && !is.test(t); i++) { await w.wait(300); t = await w.words(900); } return w.check(what, is.test(t), t.slice(0, 300)); };
/** from his door to hers: a storey is two flights, the southern one to the rock and the northern one back */
const UP = [...[6, 7, 8].flatMap((n) => { const y = 330 + n * STOREY; return [[161.9, y, -101.95], [167.4, y + STOREY / 2, -103.1], [167.2, y + STOREY / 2, -105.7], [161.2, y + STOREY, -104.7]]; }), [159.6, HERS, -107]];
/** the street before her door, and his */ const HER = [159.4, HERS, -108.9], HIM = [159.5, HIS, -107.8];

let there = false;
const back = async (w, over, chose = null) => {
  if (!there) { if (!(await w.open())) return false; there = true; }
  await w.p.evaluate(([id, n, door]) => { const s = window.one.visit.quests.save; s.over = s.over.filter((x) => x.id !== id && !/^m\d+$/.test(x.id)); for (let i = 1; i <= n; i++) s.over.push({ id: `m${i}`, how: 'done' }); for (let i = 1; i <= 20; i++) { delete s.on[`m${i}`]; delete s.past[`m${i}`]; } s.flags = s.flags.filter((f) => !f.startsWith(id)); for (const k of Object.keys(s.chose)) if (k.startsWith(`${id}.`)) delete s.chose[k]; delete s.on[id]; delete s.past[id]; if (n === 20) s.past.m20 = ['street']; if (door) { s.over.push({ id, how: 'done' }); s.chose[`${id}.door`] = door; } }, [ID, over, chose]); return true;
};
const plays = (key, what) => async (w) => {
  if (!(await back(w, 17))) return; await w.put([157.4, HIS, -106.4], 100 * Math.PI / 180, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('on the stair, before the man\'s door'); const was = await now(w);
  if (!(await goes(w, 'over to the man with the sheet', [HIM]))) return; let v = await until(w, (q) => q.use === 'Talk', 40); if (!w.check('he stands there', v.use === 'Talk' && v.shown.includes('man-downstairs'), said(v))) return;
  await w.key('KeyE'); v = await hears(w, (q) => q.step === 'flat' && !q.talk); if (!w.check('he sends him up', v.step === 'flat', said(v))) return;
  if (!(await goes(w, 'three storeys up to the door with the notes', [[159.6, HIS, -106.6], ...UP, HER]))) return; v = await until(w, (q) => q.use === 'Knock', 20); if (!w.check('one can knock', v.use === 'Knock', said(v))) return;
  await w.key('KeyE'); v = await until(w, (q) => q.talk, 20); w.check('she speaks before he can ask', v.talk && v.shown.includes('mrs-tam') && v.shown.includes('hin'), said(v)); v = await hears(w, (q) => q.step === 'bag' && !q.talk); if (!w.check('Show me how', v.step === 'bag', said(v))) return;
  v = await until(w, (q) => q.holds === 'Squeeze' || q.use === 'Squeeze', 15); if (!w.check('he has the bag', v.holds === 'Squeeze' || v.use === 'Squeeze', said(v))) return;
  await w.wait(3300); await w.key('KeyE'); await w.wait(500); await w.key('KeyE'); if (what === 'open') await heard(w, 'too quick: the boy says so', /Slower/, 5); /* (he says it once to a page) */
  let n = 0; for (let i = 0; i < 9 && (await now(w)).step === 'bag'; i++) { await w.wait(3300); if ((await now(w)).step === 'bag') { await w.key('KeyE'); n++; } } w.say?.(`squeezed ${n} times more`);
  v = await hears(w, (q) => q.asks, 40); if (!w.check('somebody knocks, and he is asked', v.asks && v.step === 'door', said(v))) return;
  for (let i = 0; i < 3 && !v.chose; i++) { await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.chose, 3); } if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  if (what === 'open') {
    v = await hears(w, (q) => q.done, 40); w.check('six people stand on the stair', v.done && v.shown.includes('man-downstairs'), said(v)); await until(w, (q) => !q.talk && q.at[0] > 163.5, 30); await w.wait(7000); await goes(w, 'past them to the door', [[162.6, HERS, -109.2]], .5); v = await until(w, (q) => q.use === 'Go out', 20); if (!w.check('the bag is the man\'s, and he can go', v.use === 'Go out' && !v.arms, said(v))) return;
  } else {
    v = await hears(w, (q) => q.step === 'clinic' && !q.talk, 60); if (!w.check('the feet stop, and he has to ask at the clinic', v.step === 'clinic', said(v))) return; v = await until(w, (q) => q.use === 'Go out', 15); await w.key('KeyE'); v = await until(w, (q) => Math.abs(q.at[0] - 159.5) < 2.5, 15); w.check('he is out on the street', Math.abs(v.at[0] - 159.5) < 2.5 && Math.abs(v.at[1] - HERS) < 1, said(v));
    // (the way to the White Wards is a walk of its own)
    await w.put([2.4, 336.9, -121.5], 8 * Math.PI / 180, 4000); if (!(await goes(w, 'along the ward to the last bed', [[2.9, 336.9, -119.5], [3.7, 336.9, -118.3]], .4))) return; v = await until(w, (q) => q.use === 'Lift', 40); if (!w.check('she gets it from under the bed', v.use === 'Lift', said(v))) return;
    await w.key('KeyE'); v = await until(w, (q) => q.step === 'battery', 10); if (!w.check('he has it in his arms', v.step === 'battery' && v.arms === 'front', said(v))) return; await goes(w, 'and walks away with it', [[2.9, 336.9, -119.5]], .5);
    await w.put([159.6, HIS, -106.6], 0, 4000); if (!(await goes(w, 'three storeys up with it', [...UP, HER], .6))) return; v = await until(w, (q) => q.use === 'Knock', 20); w.check('he still has it', v.arms === 'front' && v.use === 'Knock', said(v)); await w.key('KeyE');
    v = await hears(w, (q) => q.done, 60); if (!w.check('it stands beside the bed', v.done && !v.arms, said(v))) return; v = await until(w, (q) => q.use === 'Go out', 20);
  }
  await w.key('KeyE'); v = await until(w, (q) => Math.abs(q.at[0] - 159.5) < 2.5, 15); w.check('he is out on the street again', Math.abs(v.at[0] - 159.5) < 2.5 && Math.abs(v.at[1] - HERS) < 1, said(v)); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  // a week later: he comes up the last storey
  await w.put([161.9, HERS - STOREY + .05, -101.95], 90 * Math.PI / 180, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again(`a storey below, a week later (${what})`); if (!(await goes(w, 'and up', UP.slice(-5), .6))) return;
  await heard(w, 'she says how it is', what === 'open' ? /both ends of it/ : /We managed/, 25);
};
/** whoever comes when the last night has begun: nothing to ask for, nobody at the door, and no machine */
const late = async (w) => { if (!(await back(w, 20))) return; await w.put(HIM, 90 * Math.PI / 180, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('too late'); await goes(w, 'before his door', [HIM]); await w.wait(4000); const v = await now(w); w.check('nobody asks him anything', !v.shown.includes('man-downstairs') && v.use !== 'Talk' && !v.step, said(v)); await goes(w, 'up to hers', [[159.6, HIS, -106.6], ...UP, HER]); await w.wait(2000); const u = await now(w); w.check('and nobody opens', u.use !== 'Knock', said(u)); };

export default [['open', 420, plays('Digit1', 'open')], ['shut', 520, plays('Digit2', 'shut')], ['late', 160, late]];
