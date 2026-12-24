// The last part of The Odds by keys, as somebody meets it who has done mission 18: up the steps to her counter, what is in the big tin, both answers, and a week later; and too late, after mission 19.
// By script: the save, and where he begins. All else is by the keys. (What comes before it is the-odds.mjs.)
export const save = 'after-mission-6', as = { level: 19, coins: 100 }, url = '?city=city&stories=all';
const ID = 'the-odds';
const now = (w) => w.p.evaluate((id) => { const o = window.one, q = o.visit.quests, h = o.game.hero.pos, t = document.querySelector('.talk-reply'); return { at: [h.x, h.y, h.z].map((v) => +v.toFixed(1)), step: q.save.on[id] ?? null, done: !!q.done(id), pay: q.chose(id, 'pay') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, plays: !!o.playing?.lens, use: o.playing?.use?.()?.word ?? null, xp: o.visit.earner.total, coins: o.visit.earner.person.coins }; }, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await does?.(v); await w.wait(250); v = await now(w); } return v; };
const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 4 === 3) await w.key('Enter', 60); }); };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
const goes = async (w, what, way, near = .6) => { for (const [i, [x, y, z]] of way.entries()) { await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - y) > 1.2) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, w.text(v)); } return w.check(what, true, w.text(await w.is())); };
const heard = async (w, what, is, secs = 25) => { let t = ''; for (let i = 0; i < secs * 2 && !is.test(t); i++) { await w.wait(300); t = await w.words(900); } return w.check(what, is.test(t), t.slice(0, 200)); };
/** from the road, round the hall's south end and up the steps to the stools */ const IN = [[202.4, 250.2, 20.9], [202.4, 250.96, 18.6], [202.4, 250.96, 16.2]], ROAD = [189.6, 250.25, 19.9];
let there = false;
const back = async (w, last) => {
  if (!there) { if (!(await w.open())) return false; there = true; }
  await w.p.evaluate(([id, n]) => {
    const s = window.one.visit.quests.save; s.over = s.over.filter((x) => x.id !== id && !/^m\d+$/.test(x.id)); for (let i = 1; i <= 20; i++) { delete s.on[`m${i}`]; delete s.past[`m${i}`]; if (i <= n) s.over.push({ id: `m${i}`, how: 'done' }); }
    for (const k of Object.keys(s.chose)) if (k === `${id}.pay`) delete s.chose[k]; if (n > 18) { delete s.on[id]; delete s.past[id]; } else { s.on[id] = 'settle'; s.past[id] = ['cup', 'coin', 'friday', 'night']; s.chose[`${id}.bet`] = 'coin'; }
    const W = window.one.words; W.enter(null); for (const k of [...W.had.keys()]) if (k.startsWith(`${id}/`)) W.had.delete(k);
  }, [ID, last]);
  await w.put(ROAD, 90 * Math.PI / 180, 2500); await w.p.evaluate(() => window.one.visit.keep()); return true;
};
const plays = (key, what) => async (w) => {
  if (!(await back(w, 18))) return; await w.again('on the road'); const was = await now(w); w.check('the story goes on after mission 18', was.step === 'settle', said(was));
  if (!(await goes(w, 'up to her counter', IN))) return; let v = await until(w, (q) => q.talk || q.use === 'Talk', 12); if (!v.talk) await w.key('KeyE'); v = await hears(w, (q) => q.asks, 40); if (!w.check('two hundred months, and he is asked', v.asks && v.step === 'pay', said(v))) return;
  for (let i = 0; i < 3 && !v.pay; i++) { await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.pay, 3); } if (!w.check(`his answer is kept: ${what}`, v.pay === what, said(v))) return;
  v = await hears(w, (q) => q.done, 40); if (!w.check('it is over', v.done, said(v))) return; await w.wait(1200); v = await now(w); w.check('it is paid, and he can walk again', v.xp > was.xp && v.coins > was.coins && !v.plays && !v.talk, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins, ${said(v)}`);
  await goes(w, 'down to the road again', [...IN].reverse()); await w.put(ROAD, 90 * Math.PI / 180, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again(`on the road, a week later (${what})`); if (!(await goes(w, 'up to her counter a week later', IN))) return; v = await now(w);
  if (what === 'lid') { const n = v.shown.filter((x) => /^stool \d/.test(x)).length; w.check('all eight stools are taken', n === 8, said(v)); } else { w.check('nobody sits there', !v.shown.some((x) => /^stool \d/.test(x)), said(v)); await heard(w, 'she says how it goes', /much call for tea/); }
};
const late = async (w) => { if (!(await back(w, 19))) return; await w.again('too late'); if (!(await goes(w, 'up to her counter', IN))) return; const v = await now(w); w.check('nothing is asked of him', !v.step && v.use !== 'Talk' && v.shown.includes('miss-chau'), said(v)); await heard(w, 'she has given up sugar', /given up sugar/); };

export default [['roof', 240, plays('Digit1', 'roof')], ['lid', 240, plays('Digit2', 'lid')], ['late', 120, late]];
