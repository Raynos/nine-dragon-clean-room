// The Long Hour, by keys and whole, once with each answer: Old Chu at the ladder's foot, up into the clock, the four who guard it, the wheel wound over,
// the tooth, the pin if the new one goes in, and down again.
export const save = 'after-mission-6', url = '?city=city&stories=all', as = { level: 8 };
const ID = 'the-long-hour', STREET = [-206.46, 250.1, 73.96], CHU = [-208.3, 74.2], WIND = [-206.85, 75.85], HATCH = [-204.85, 77.3], UP = 275.5;
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1);
  return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, done: !!q.done(id), chose: q.chose(id, 'tooth') ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: !!o.words.talking, line: o.words.line ?? null, use: o.playing?.use?.()?.word ?? o.playing?.prompt?.text ?? null, near: o.game.fight.foes.filter((m) => m.alive && m.awake && m.den !== id).map((m) => `${m.kind?.name ?? m.den} ${Math.round(Math.hypot(m.pos.x - h.x, m.pos.z - h.z))} m`), men: o.game.fight.foes.filter((m) => m.alive && !m.yielded && m.den === id).length, xp: o.visit.earner.total, coins: o.visit.earner.person.coins };
}, ID);
const said = (v) => JSON.stringify({ ...v, shown: v.shown.length }), until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await w.wait(250); v = await now(w); } return v; };
const listens = async (w) => { for (let i = 0; i < 40 && (await now(w)).talk; i++) { await w.key('Enter'); await w.wait(400); } };
/** (in small steps: one long wait is a burst of pictures, in which a held key counts no time) */
const holds = async (w, key, secs) => { await w.p.keyboard.down(key); for (let i = 0; i < secs * 59; i++) await w.wait(17); await w.p.keyboard.up(key); };

let there = false;
const plays = (key, what) => async (w) => {
  if (!there) { if (!(await w.open())) return; there = true; }
  await w.p.evaluate((id) => { const { quests: q, won } = window.one.visit; for (const m of ['m5', 'm6', 'm7']) if (!q.done(m)) q.save.over.push({ id: m, how: 'done' }); q.save.over = q.save.over.filter((x) => x.id !== id); for (const k of Object.keys(q.save.chose)) if (k.startsWith(`${id}.`)) delete q.save.chose[k]; delete q.save.on[id]; delete q.save.past[id]; delete won.fallen['clock-guards']; const i = won.camps.indexOf('clock-guards'); if (i >= 0) won.camps.splice(i, 1); }, ID);
  await w.put(STREET, w.WEST, 1500); let v = await until(w, (x) => x.shown.includes('old-chu'), 40); if (!w.check('Old Chu stands at the foot of the ladder', v.shown.includes('old-chu'), said(v))) return; const was = v;
  // (the street's patrol may come by before the story keeps it away)
  for (let i = 0; i < 4; i++) { if ((await now(w)).near.length) { w.say('   the patrol:', JSON.stringify((await now(w)).near)); await w.e.fight(20, () => false); } await w.e.walk(...CHU, 0.5, 6); v = await until(w, (x) => x.use === 'Talk', 3); if (v.use === 'Talk') break; } if (!w.check('he can be spoken to', v.use === 'Talk', said(v))) return;
  await w.key('KeyE'); await w.wait(1500); w.check('he speaks', (await now(w)).talk); await listens(w); v = await until(w, (x) => x.step === 'clear', 6); if (!w.check('the clock is his to clear', v.step === 'clear', said(v))) return;
  await w.e.walk(-208.75, 73.15, 0.4, 5); v = await until(w, (x) => x.use === 'Go up', 5); if (!w.check('he can go up', v.use === 'Go up', said(v))) return;
  await w.key('KeyE'); v = await until(w, (x) => x.at[1] > UP, 12); if (!w.check('he stands in the clock', v.at[1] > UP, said(v))) return; v = await until(w, (x) => x.men > 0, 6); w.check('two are in it already', v.men === 2, said(v));
  let lost = 0; for (let i = 0; i < 14; i++) {
    const r = await w.e.fight(8, () => false); v = await now(w); w.say(`   ${(i + 1) * 8} s:`, JSON.stringify({ blows: r.blows, answers: r.answers, low: r.low }), said(v)); if (v.step !== 'clear') break;
    if (r.down) { lost++; await w.wait(6000); v = await now(w); if (v.at[1] < UP) { await w.e.walk(-208.75, 73.15, 0.4, 20); v = await until(w, (x) => x.use === 'Go up', 5); await w.key('KeyE'); await until(w, (x) => x.at[1] > UP, 12); } }
  }
  if (!w.check('all four are beaten', v.step === 'strike', `lost ${lost} times, ${said(v)}`)) return;
  await w.e.walk(...WIND, 0.5, 10); v = await until(w, (x) => x.use === 'Wind it over', 15); if (!w.check('it strikes, and the wheel can be wound', v.use === 'Wind it over', said(v))) return;
  await holds(w, 'KeyE', 4.6); v = await until(w, (x) => x.step === 'tooth' && x.talk, 14); if (!w.check('the light changes stairs, and Chu sits on his rung', v.step === 'tooth' && v.talk, said(v))) return;
  for (let i = 0; i < 25 && (await now(w)).line !== null; i++) { await w.key('Enter'); await w.wait(400); }
  await holds(w, key, 1.6); await w.wait(1500); await listens(w); v = await until(w, (x) => x.step !== 'tooth', 8); w.check(`his answer is kept: ${what}`, v.chose === what, said(v));
  if (what === 'set') { await w.e.walk(...WIND, 0.5, 8); v = await until(w, (x) => x.use === 'Hold it still', 6); if (!w.check('the wheel can be held', v.use === 'Hold it still', said(v))) return; await holds(w, 'KeyE', 3.6); }
  v = await until(w, (x) => x.done, 15); w.check('it is over', v.done, said(v)); await w.wait(9000); v = await now(w); w.check('it is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  await w.e.walk(...HATCH, 0.4, 8); v = await until(w, (x) => x.use === 'Go down', 5); if (!w.check('he can go down', v.use === 'Go down', said(v))) return;
  await w.key('KeyE'); v = await until(w, (x) => x.at[1] < 251, 12); await w.wait(1500); v = await now(w); w.check('he stands in the street again, and Chu is there', v.at[1] < 251 && v.shown.includes('old-chu'), said(v));
};
export default [['the new tooth', 260, plays('Digit1', 'set')], ['as she is', 240, plays('Digit2', 'left')]];
