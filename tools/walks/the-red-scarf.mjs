// The Red Scarf, by keys and whole, once with each answer: his daughter behind the barrels, three men brought down in the second in which he swings, what he is told, and
// what the lane shows when the page is opened again. By script: the save, that mission 9 is done, and the story taken back for the second answer.
export const save = 'after-mission-6', url = '?city=city', as = { level: 10, coins: 600 };
const ID = 'the-red-scarf', T = (-31.34 * Math.PI) / 180;
/** the rules' own metres (x across the way, z back to where he hides) in the city: src/one/stories/temple-street/the-red-scarf.ts, `on` */
const on = (x, z) => { const q = 2 + x, s = -3.2 + z; return [-119 + q * Math.cos(T) + s * Math.sin(T), -q * Math.sin(T) + s * Math.cos(T)]; };
/** where the three things lie along the barrels (story/games.json, three-swings) */ const THINGS = [-3.5, 3.5, -1];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1), casts = [...o.game.extras].filter((e) => e.shown && e.all?.get), him = casts.map((c) => c.all.get('mr-chor')).find(Boolean);
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'chor') ?? null, shown: casts.flatMap((e) => [...e.shown]), talk: !!o.words.talking, line: o.words.line ?? null, use: o.playing?.use?.()?.word ?? null, swings: !!him?.st.action, xp: o.visit.earner.total, coins: o.visit.earner.person.coins, men: o.game.fight.foes.filter((m) => m.alive && !m.yielded && m.awake).length };
}, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 8 && !yes(v); i++) { await w.wait(120); v = await now(w); } return v; };
const listens = async (w) => { for (let i = 0; i < 40 && (await now(w)).talk; i++) { await w.key('Enter'); await w.wait(400); } };
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };

let there = false;
const plays = (key, what) => async (w) => {
  const second = there; if (!there) { if (!(await w.arrives('temple-street/stop'))) return; there = true; }
  await w.p.evaluate((id) => { const { quests: q } = window.one.visit; for (const m of ['m7', 'm8', 'm9']) if (!q.done(m)) q.save.over.push({ id: m, how: 'done' }); q.save.over = q.save.over.filter((x) => x.id !== id); for (const k of Object.keys(q.save.chose)) if (k.startsWith(`${id}.`)) delete q.save.chose[k]; delete q.save.on[id]; delete q.save.past[id]; }, ID);
  // (a story that was over when the page opened has not made what it is played with: it begins anew with a new visit)
  if (second) { const [x, z] = on(0.6, 5); await w.put([x, 110.1, z], w.NORTH, 4000); await w.again('from the beginning'); }
  const [x0, z0] = on(-0.5, 6.5); await w.put([x0, 110.1, z0], w.NORTH, 2000); let v = await until(w, (x) => x.shown.includes('chor-daughter'), 30);
  if (!w.check('she is behind the barrels, and he in the road', v.shown.includes('chor-daughter') && v.shown.includes('mr-chor'), said(v))) return; const was = v;
  await w.e.walk(...on(-2.3, 2.6), 0.5, 9, { flat: true }); v = await until(w, (x) => x.use === 'Talk', 5); if (!w.check('she can be spoken to', v.use === 'Talk', said(v))) return;
  await w.key('KeyE'); await w.wait(1200); w.check('she speaks', (await now(w)).talk); await listens(w); v = await until(w, (x) => x.step === 'swings', 6); if (!w.check('the swings are his to help', v.step === 'swings', said(v))) return;
  // One thing after the other. A blow that nobody helped is followed by the same one again, a second or two later
  let n = 0, missed = 0;
  for (let i = 0; i < 14 && n < 3 && (await now(w)).step === 'swings'; i++) {
    await w.e.walk(...on(THINGS[n], 1.75), 0.5, 7, { flat: true }); await until(w, (x) => !x.swings, 4); v = await until(w, (x) => x.swings || x.step !== 'swings', 14); if (v.step !== 'swings') break;
    await w.wait(260); const { use } = await now(w); await w.key('KeyE'); w.say(`   swing ${i + 1}, thing ${n + 1}: the button says "${use}"`); await w.wait(2100);
    const again = await until(w, (x) => x.swings, 2.6); if (again.swings && again.step === 'swings') { missed++; w.say('   missed'); } else n++;
  }
  v = await until(w, (x) => x.step === 'chor' && x.talk, 20); if (!w.check('all are down, and he sits in his chair again', v.step === 'chor', `${missed} missed, ${said(v)}`)) return; w.check('he speaks to the road', v.talk, said(v));
  for (let i = 0; i < 25 && (await now(w)).line !== null; i++) { await w.key('Enter'); await w.wait(400); }
  await holds(w, key, 1.6); await w.wait(1500); if (what === 'hidden') await listens(w); v = await until(w, (x) => x.step !== 'chor', 8); w.check(`his answer is kept: ${what}`, v.chose === what, said(v));
  if (what === 'told' && !v.done) { v = await until(w, (x) => x.talk || x.done, 4); if (!v.talk && !v.done) { await w.e.walk(...on(0.5, -2.95), 0.6, 12, { flat: true }); v = await until(w, (x) => x.talk || x.use === 'Talk', 6); if (!v.talk) await w.key('KeyE'); await w.wait(800); } await listens(w); }
  v = await until(w, (x) => x.done, 15); w.check('it is over', v.done, said(v)); await w.wait(9000); v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  w.check('and the sword is his', await w.p.evaluate(() => window.one.visit.gear.rewards.includes('chors-sword')));
  const [x1, z1] = on(0.6, 5); await w.put([x1, 110.1, z1], w.NORTH, 4000); await w.again('a week later'); v = await until(w, (x) => x.shown.includes(what === 'hidden' ? 'mr-chor' : 'chor-daughter'), 20); // (the street's own four are there at once)
  w.check(what === 'hidden' ? 'he sits in the row, with the poles beside him' : 'only his daughter is there, at her door', what === 'hidden' ? v.shown.includes('mr-chor') : v.shown.includes('chor-daughter') && !v.shown.includes('mr-chor'), said(v));
  await w.e.walk(...on(0, -3.1), 0.7, 14, { flat: true }); w.say('   he hears:', (await w.words(3000)).slice(-160)); const e = await w.is(); w.check('the way through is free', e.y > 109.5, w.text(e));
};
export default [['hidden', 280, plays('Digit2', 'hidden')], ['told', 260, plays('Digit1', 'told')]];
