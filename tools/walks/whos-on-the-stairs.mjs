// Who's on the Stairs, on Hum Street, by keys and whole, once with each answer: Auntie Kiu, the seat at her door till the lamp goes out, five floors in the dark by lights of ten seconds,
// Wah on the top landing, down to the third stair, and what he tells her; opened again on the stair, a week later, and too late.
// By script: the save, where he begins, and the story taken back for the second answer.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 4, coins: 100 };
const ID = 'whos-on-the-stairs', G = 215.08, Y0 = 211.15, D = 2.1;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1), t = document.querySelector('.talk-reply');
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'kiu') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])).filter((x) => /^(kiu|wah|man-with-a-list)$/.test(x)), talk: !!o.words.talking, asks: !!t && t.getBoundingClientRect().width > 0, line: o.words.line?.text ?? o.words.line ?? null, use: o.playing?.use?.()?.word ?? null, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs, does = null) => { let v = await now(w); for (let i = 0; i < secs * 5 && !yes(v); i++) { await does?.(v); await w.wait(200); v = await now(w); } return v; };
const hears = (w, yes, secs = 60) => { let n = 0; return until(w, yes, secs, async (v) => { if (v.talk && !v.asks && n++ % 4 === 3) await w.key('Enter', 60); }); };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };
/** in the shop and before the house door */ const ASKS = [77, -168.7], SEAT = [76.2, -166.8], DOOR = [75.9, -165.8];
const uses = async (w, word, [x, z], what) => { await w.e.walk(x, z, 0.35, 10, { flat: true }); const v = await until(w, (q) => q.use === word, 5); if (!w.check(what, v.use === word, said(v))) return false; await w.key('KeyE'); await w.wait(300); return true; };
/** one floor up: the flight away from the doors, the turn, the flight back. The button is on the outer wall */
const floor = async (w, n) => { for (const [x, z] of [[81.1, -165.2], [81.1, -169.6], [83.1, -169.6], [83.1, -165.1]]) await w.e.walk(D + x, z, 0.3, 8, { flat: true }); const v = await w.is(); return w.check(`floor ${n}`, Math.abs(v.y - (Y0 + n * 2.5)) < 0.4, w.text(v)); };
const light = async (w, n) => { await w.e.walk(D + 82.9, -164.6, 0.3, 6, { flat: true }); const v = await until(w, (q) => q.use === 'Light', 3); if (!w.check(`the light on landing ${n}`, v.use === 'Light', said(v))) return false; await w.key('KeyE'); return true; };

let there = false;
const back = async (w, over = []) => {
  if (!there) { if (!(await w.arrives('hum-street/stop'))) return false; there = true; }
  await w.p.evaluate(([id, more]) => { const v = window.one.visit, s = v.quests.save; s.over = s.over.filter((x) => x.id !== id); for (const m of more) if (!v.quests.done(m)) s.over.push({ id: m, how: 'done' }); s.flags = s.flags.filter((f) => !f.startsWith(id)); for (const k of Object.keys(s.chose)) if (k.startsWith(`${id}.`)) delete s.chose[k]; delete s.on[id]; delete s.past[id]; }, [ID, over]);
  await w.put([74.2, G + 0.03, -168], w.EAST, 2500); await w.p.evaluate(() => window.one.visit.keep()); return w.again(over.length ? 'too late' : 'before her shop');
};
const plays = (key, what) => async (w) => {
  if (!(await back(w))) return; const was = await now(w); let v = await until(w, (q) => q.shown.includes('kiu'), 30); w.check('she sits at her bench, and a man with a list stands in the street', v.shown.includes('kiu') && v.shown.includes('man-with-a-list'), said(v));
  if (!(await uses(w, 'Talk', ASKS, 'she can be spoken to'))) return; v = await hears(w, (q) => q.step === 'listen' && !q.talk); if (!w.check('she asks him to sit by her door', v.step === 'listen', said(v))) return;
  if (!(await uses(w, 'Sit down', SEAT, 'the seat at her door'))) return; const lines = new Set(); v = await until(w, (q) => q.step === 'up', 60, (q) => { if (q.line) lines.add(typeof q.line === 'string' ? q.line : JSON.stringify(q.line)); }); w.say('   he heard:', [...lines].join(' | ').slice(0, 400)); if (!w.check('he has sat there till the third stair', v.step === 'up', said(v))) return;
  if (!(await uses(w, 'Go up', DOOR, 'the house door'))) return; v = await until(w, (q) => q.at[0] > 82, 8); await w.wait(900); if (!w.check('he stands inside', v.at[0] > 82, said(await now(w)))) return;
  let twice = false;
  for (let n = 0; n < 5; n++) {
    if (n !== 4 && !(await light(w, n))) return; if (!(await floor(w, n + 1))) return; if (n !== 1 || twice) continue;
    // two floors up the page is closed and opened again
    twice = true; await w.p.evaluate(() => window.one.visit.keep()); await w.open(); await w.wait(3000); const q = await now(w), h = await w.is(); w.check('opened again on the stair: he stands on something, and it goes on', q.step === 'up' && h.hp > 0 && (h.x > 82 ? h.y > Y0 - 0.5 : h.y > G - 1), said(q));
    if (q.at[0] < 82) { if (!(await uses(w, 'Go up', DOOR, 'in by the house door again'))) return; await until(w, (x) => x.at[0] > 82, 8); await w.wait(900); n = -1; }
  }
  if (!(await light(w, 5))) return; w.check('nobody is there in the light', (await now(w)).step === 'up'); await w.wait(17500); if (!(await light(w, 'five, the second time'))) return; v = await until(w, (q) => q.step !== 'up', 4); if (!w.check('an old man stands there', v.shown.includes('wah'), said(v))) return;
  v = await hears(w, (q) => q.step === 'kiu', 60); if (!w.check('he says why he climbs', v.step === 'kiu', said(v))) return;
  v = await hears(w, (q) => q.asks, 14); if (!v.asks) { await w.e.walk(D + 82.9, -165.3, 0.3, 6, { flat: true }); v = await hears(w, (q) => q.asks, 30); } if (!w.check('on the third stair he stops, and asks', v.asks, said(v))) return;
  for (let i = 0; i < 3 && !v.chose; i++) { await w.wait(700); await holds(w, key, 1.8); v = await until(w, (q) => !!q.chose, 3); } if (!w.check(`his answer is kept: ${what}`, v.chose === what, said(v))) return;
  v = await until(w, (q) => q.at[0] < 80, 12); w.check('he stands before her again', v.at[0] < 80 && Math.abs(v.at[1] - G) < 0.6, said(v)); v = await until(w, (q) => q.talk || q.done, 6); if (!v.talk && !v.done) await uses(w, 'Talk', ASKS, 'he speaks to her'); v = await hears(w, (q) => q.done, 60);
  if (!w.check('it is over', v.done, said(v))) return; await w.wait(7000); v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`); w.check('and the oiled umbrella is his', await w.p.evaluate(() => window.one.visit.gear.rewards.includes('oiled-umbrella')));
  await w.e.walk(74.4, -168, 0.5, 8, { flat: true }); const b = await w.is(); w.check('and he can walk away', b.x < 75.4, w.text(b)); await w.put([74.2, G + 0.03, -168], w.EAST, 2500); await w.p.evaluate(() => window.one.visit.keep()); await w.again('a week later'); v = await until(w, () => false, 8); const at = await w.p.evaluate(() => window.one.visit.streets.at('nine-homes-block'));
  if (what === 'tell') w.check('both are gone, and the door is papered over', !v.shown.includes('kiu') && !v.shown.includes('wah') && at.includes('company-paper'), `${said(at)} ${said(v)}`); else w.check('she sits there still, and nine windows are lit', v.shown.includes('kiu') && at.includes('nine-windows-lit') && at.includes('new-shoes'), `${said(at)} ${said(v)}`);
  await w.e.walk(...DOOR, 0.4, 8, { flat: true }); v = await until(w, () => false, 2); w.check('the house door is shut for him', v.use !== 'Go up', said(v));
};
/** mission 9 is over, and he has never sat there */
const late = async (w) => { if (!(await back(w, ['m7', 'm8', 'm9']))) return; const v = await until(w, () => false, 8), at = await w.p.evaluate(() => window.one.visit.streets.at('nine-homes-block')); w.check('too late: the block is dark, and nobody asks him anything', at.includes('block-dark') && v.use !== 'Talk' && !v.shown.includes('man-with-a-list'), `${said(at)} ${said(v)}`); };
export default [['tell', 420, plays('Digit1', 'tell')], ['nobody', 420, plays('Digit2', 'nobody')], ['late', 110, late]];
