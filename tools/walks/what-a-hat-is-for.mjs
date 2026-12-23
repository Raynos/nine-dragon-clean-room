// What a Hat Is For, in the stair street behind the temple, by keys and whole, once with each answer: from the public stair along the lane and up between the ten doors, her door, the third knock
// in the dark, over the roofs after him, the ridge; the street with its hats, or her empty chest; what there is when the storm has broken and a week later, and that it is over in time.
// By script: the save, where he begins, and the story taken back for the second answer. All else is by the keys. Where the thief runs is read from the page, for a player sees him.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 19, coins: 100 };
export const reads = [['src/districts/hatless-street/card.ts', "story: true, name:", "story: true, open: true, name:"]];
const ID = 'what-a-hat-is-for', O = [-127.9, -.8], D = [-.524, .852], R = [-.852, -.524];
/** the street's own measure: s up it, t to the rock, and how high the street lies there */
const on = (s, t, up = null) => { const k = Math.min(4, Math.max(0, Math.floor((s - 5) / 8))), into = s - 5 - k * 8, y = up ?? (s < 5 ? 0 : into >= 2.4 ? (k + 1) * .95 : k * .95 + (into / 2.4) * .95); return [O[0] + D[0] * s + R[0] * t, 180 + y, O[1] + D[1] * s + R[1] * t]; };
const roof = (s, t) => on(s, t, (Math.min(4, Math.floor((s - 5) / 8)) + 1) * .95 + 3.55);
const now = (w) => w.p.evaluate(([id, ox, oz]) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero, r = (v) => +v.toFixed(1), t = document.querySelector('.talk-reply'), p = o.playing?.prompt, cast = [...o.game.extras].find((e) => e.all?.get?.('tak')), f = o.game.fight.fighter, k = cast?.all.get('tak'), st = (v) => { const x = v.x - ox, z = v.z - oz; return [r(-.524 * x + .852 * z), r(-.852 * x - .524 * z), r(v.y - 180)]; };
  return { at: st(h.pos), tak: k?.body.group.visible ? st(k.pos) : null, step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'tak') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, use: o.playing?.use?.()?.word ?? null, holds: p?.text ?? null, hp: f.hp, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, [ID, ...O]);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 5 && !yes(v); i++) { await does?.(v); await w.wait(200); v = await now(w); } return v; };
const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 5 === 4) await w.key('Enter', 60); }); };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
const goes = async (w, what, way, near = .5) => { for (const [i, [x, y, z]] of way.entries()) { await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - y) > 1.6) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, w.text(v)); } return w.check(what, true, w.text(await w.is())); };
const heard = async (w, what, is, secs = 30) => { let t = ''; for (let i = 0; i < secs * 2 && !is.test(t); i++) { await w.wait(300); t = await w.words(900); } return w.check(what, is.test(t), t.slice(0, 300)); };
const LANE = [[-126.5, 180, -34], [-129.4, 180, -30.9], [-133.6, 180, -26.4], [-135.8, 180, -18], [-138.2, 180, -9.4], [-138.6, 180, -5.4], on(2.6, 4), on(3, 0)], UP = [7.6, 13.5, 21.5, 29.5, 37.5].map((s) => on(s, .4)), ASKS = on(41.1, -.6);
/** after him: out of the room, up the iron stair, down the rock's row, over the boards */
const AFTER = [on(41.7, -4), on(41.7, -1.4), on(44, -1.7, 4.8), on(44, 3.6, 8.3), roof(39.4, 5), roof(36.4, 6.1), roof(33, 5.4), roof(28.2, 4), roof(24, 4.6), roof(20.6, 6.2), roof(17.4, 5.4), roof(17.2, 3), roof(17.2, -3.4), roof(20, -4.2), roof(23, -4), roof(26, -3.8)];
let there = false;
const back = async (w, over, o = {}) => {
  if (!there) { if (!(await w.open())) return false; there = true; }
  await w.p.evaluate(([id, n, day, chose]) => { const W = window.one.words; /* (what he has heard is kept, and is not said twice in one save) */ W.enter(null); for (const k of [...W.had.keys()]) if (k.startsWith(`${id}/`)) W.had.delete(k); const s = window.one.visit.quests.save; s.over = s.over.filter((x) => x.id !== id && !/^m\d+$/.test(x.id)); for (let i = 1; i <= n; i++) s.over.push({ id: `m${i}`, how: 'done' }); for (let i = 1; i <= 20; i++) { delete s.on[`m${i}`]; delete s.past[`m${i}`]; } if (n >= 19) s.past.m19 = ['streets', 'valves']; for (const k of Object.keys(s.chose)) if (k.startsWith(`${id}.`)) delete s.chose[k]; delete s.on[id]; delete s.past[id]; if (day) s.on.m19 = 'streets'; if (chose) { s.over.push({ id, how: 'done' }); s.chose[`${id}.tak`] = chose; } }, [ID, over, !!o.day, o.chose ?? null]); return true;
};
const opens = async (w, what, at, facing = 0) => { await w.put(at, facing, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again(what); };
const plays = (key, what) => async (w) => {
  if (!(await back(w, 18, { day: true }))) return; await opens(w, 'at the foot of the public stair', [-125.3, 180.1, -35.2]); const was = await now(w);
  if (!(await goes(w, 'along the lane to the forecourt', LANE))) return; if (!(await goes(w, 'up between the ten doors', [...UP, ASKS]))) return;
  let v = await until(w, (q) => q.use === 'Talk', 10); if (!w.check('she stands before the tenth', v.use === 'Talk' && v.shown.includes('step-woman'), said(v))) return; await w.key('KeyE'); v = await hears(w, (q) => q.step === 'dark' && !q.talk); if (!w.check('Go and sit in it', v.step === 'dark', said(v))) return;
  if (!(await goes(w, 'in by her door', [on(41.7, -1.4), on(41.7, -4)], .4))) return; v = await until(w, (q) => q.use === 'Sit down', 8); if (!w.check('there is a chair', v.use === 'Sit down', said(v))) return; await w.key('KeyE');
  await w.wait(2500); if (key === 'Digit1') { await w.key('KeyE'); await w.wait(800); v = await now(w); w.check('a tap is not the sound', v.step === 'dark', said(v)); }
  if (!(await heard(w, 'three knocks', /got the hat/, 45))) return; await w.key('KeyE'); v = await until(w, (q) => q.step === 'chase' && !q.holds, 10); if (!w.check('he answers, and there is somebody to catch', v.step === 'chase', said(v))) return;
  let low = 999, high = 0; for (const [x, y, z] of AFTER) { if ((await now(w)).step !== 'chase') break; await w.e.walk(x, z, .7, 6, { flat: true, until: async () => (await now(w)).step !== 'chase' }); v = await now(w); high = Math.max(high, v.at[2]); if (v.tak) low = Math.min(low, Math.hypot(v.at[0] - v.tak[0], v.at[1] - v.tak[1])); w.say('   after him', JSON.stringify([v.at, v.tak])); if (v.step === 'chase' && Math.abs(v.at[2] + 180 - y) > 1.7) { w.check('he keeps to the roofs', false, said(v)); return; } }
  v = await until(w, (q) => q.step === 'tak', 6); if (!w.check('he has him, over the street', v.step === 'tak' && high > 8, `${said(v)}, nearest ${low.toFixed(1)}`)) return;
  v = await until(w, (q) => q.talk || q.use === 'Talk', 5); if (!v.talk) { await goes(w, 'over to the ridge', [roof(23.6, -4)]); await until(w, (q) => q.use === 'Talk', 5); await w.key('KeyE'); }
  v = await hears(w, (q) => q.asks); if (!w.check('they ask him', v.asks, said(v))) return; for (let i = 0; i < 3 && !v.chose; i++) { await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.chose, 3); } if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  if (what === 'take') { v = await until(w, (q) => q.talk && q.at[2] < 4, 15); if (!w.check('down in the street, and they have all got up', v.talk && v.at[2] < 4 && v.shown.includes('step-1'), said(v))) return; v = await hears(w, (q) => q.done); if (!w.check('it was good soup', v.done, said(v))) return; await heard(w, 'the one with the children knocks', /Say your name first/, 30); }
  else {
    v = await until(w, (q) => q.done, 20); if (!w.check('he keeps it', v.done, said(v))) return; await w.wait(9000); v = await now(w); w.check('he is gone with the sack', !v.shown.includes('tak'), said(v));
    await goes(w, 'down into the street', [on(24.5, -1.2, 2.85)], .8); await goes(w, 'and up to her', [on(29.5, .4), on(37.5, .4), ASKS]); await heard(w, 'he had my blankets', /he had my blankets/, 20);
  }
  v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  if (what === 'keep') { await back(w, 19, { chose: 'keep' }); await opens(w, 'when the storm has broken', on(12, 0)); await goes(w, 'up to number four', [on(13.5, 0), on(18, .4)]); await heard(w, 'dry in the middle', /dry in the middle/, 20); await heard(w, 'goodnight', /Goodnight, Tak/, 20); }
  await back(w, 20, { chose: what }); await opens(w, 'a week later', on(what === 'take' ? 20 : 11, 0));
  if (what === 'take') { await goes(w, 'up to the step he mends', [on(26, .5)]); await heard(w, 'a nail of his own', /put a nail in for me/, 20); } else { await goes(w, 'up the street', [on(13.5, .4)]); await heard(w, 'the handles', /do the handles/, 40); }
};
/** whoever comes too late: hats, blankets, nobody of the story */
const late = async (w) => { if (!(await back(w, 19))) return; await opens(w, 'too late', on(20, 0)); await goes(w, 'up the street', [on(29.5, .4), on(37.5, .4)]); await w.wait(1500); const v = await now(w); w.check('nobody waits there', v.use !== 'Talk' && !v.step && !v.shown.includes('step-woman') && !v.shown.includes('tak'), said(v)); };

export default [['take', 420, plays('Digit1', 'take')], ['keep', 480, plays('Digit2', 'keep')], ['late', 120, late]];
