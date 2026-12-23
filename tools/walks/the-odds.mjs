// The Odds on Station Road by keys, as somebody meets it who has done mission 6: from the road to the tea counter, her talk, one coin, Friday, the six at the
// cupboard, and then a page opened again. No picture is drawn. Until it is open for everybody, `stories=all` lets him meet it.
export const save = 'after-mission-6', as = { level: 8, coins: 100 }, url = '?city=city&stories=all';
export const COUNTER = [202.2, 250.96, 16.3], ID = 'the-odds';
export const story = (w) => w.p.evaluate((id) => { const o = window.one, q = o?.visit?.quests; return { step: q?.step(id)?.id ?? null, bet: q?.chose?.(id, 'bet') ?? null, line: o?.game?.line ?? null, armed: !!o?.game?.armed, coins: o?.visit?.earner?.person?.coins, goal: o?.mmo?.goal ? { ...o.mmo.goal } : null }; }, ID);
/** he goes there by the corners that a body can take */
export const goes = async (w, what, to) => {
  const way = await w.p.evaluate((b) => { const g = window.one.game, p = g.fight.nav.path({ ...g.hero.pos }, { x: b[0], y: b[1], z: b[2] }); return p && p.map((q) => [q.x, q.y, q.z]); }, to); if (!w.check(`${what}: there is a way`, !!way)) return false;
  for (const [x, , z] of way) await w.e.walk(x, z, 0.6, 9, { flat: true }); const v = await w.is(); return w.check(`${what}: he is there`, Math.hypot(v.x - to[0], v.z - to[2]) < 1.6 && Math.abs(v.y - to[1]) < 0.8, w.text(v));
};
/** he presses on through a talk until it is over */
export const hears = async (w, secs = 60) => { const end = Date.now() + secs * 1000, said = new Set(); let s = await story(w); while ((s.line || !s.armed) && Date.now() < end) { if (s.line) said.add(s.line); await w.key('KeyE'); await w.wait(700); s = await story(w); } return { ...s, said: [...said] }; };
/** the word at the counter, pressed */
export const press = async (w, word) => { const v = await w.until((q) => q.use === word, 8); if (!w.check(`one can press "${word}"`, v.use === word, w.text(v))) return false; await w.key('KeyE'); await w.wait(900); return true; };
/** the six at the cupboard, beaten one pair after the other */
export const night = async (w) => {
  const from = Date.now(); let won = 0, down = false; while ((await story(w)).step === 'night' && Date.now() - from < 200_000 && !down) { const v = await w.is(ID); if (!v.men) { await w.wait(400); continue; } const r = await w.e.fight(60); down = r.down; won += r.won ? 1 : 0; w.say('   a fight', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, low: r.low, max: r.max, by: r.by })); }
  const s = await story(w); w.check('the six are beaten, and the story rests', s.step === 'settle' && !down, `${JSON.stringify(s)}, ${((Date.now() - from) / 1000).toFixed(0)} s, fights won ${won}`);
};

export default [
  ['way', 150, async (w) => { if (!(await w.arrives('station-road/travel'))) return; await goes(w, 'from the road to the counter', COUNTER); }],
  ['talk', 120, async (w) => { await w.put(COUNTER, w.WEST); if (!(await press(w, 'Talk'))) return; const s = await hears(w); w.check('she tells what is in the cupboard', s.step === 'coin' && s.said.length >= 4, JSON.stringify(s)); }],
  ['coin', 90, async (w) => { const was = await story(w); if (!(await press(w, 'Put it in'))) return; const v = await w.until(async () => (await story(w)).bet === 'coin', 6), s = await story(w); w.check('one coin of his is in the tin', s.bet === 'coin' && s.coins === was.coins - 1, `${was.coins} to ${s.coins}, ${w.text(v)}`); await w.wait(4500); const t = await hears(w); w.check('it is Friday, and she says who comes', t.step === 'night' && t.said.length >= 1, JSON.stringify(t)); }],
  ['night', 230, (w) => night(w)],
  ['again', 150, async (w) => { await w.put(COUNTER, w.WEST); await w.again('at the counter'); const s = await story(w); w.check('it still rests, with his coin in the tin', s.step === 'settle' && s.bet === 'coin', JSON.stringify(s)); await w.put([202.2, 250.96, 16.85], w.WEST, 900); await press(w, 'Read'); w.say('   it says:', await w.words()); }],
  ['back', 120, async (w) => { await w.put(COUNTER, w.WEST); await goes(w, 'from the counter to the road', [186, 250.2, 19.5]); }],
];
