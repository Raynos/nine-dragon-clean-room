// The Odds on Station Road by keys, as somebody meets it who has done mission 6: from the road to the tea counter, her talk, one coin, Friday, the six at the
// cupboard, and then a page opened again. No picture is drawn. Until it is open for everybody, `stories=all` lets him meet it.
export const save = 'after-mission-6', as = { level: 8, coins: 100 }, url = '?city=city&stories=all';
export const COUNTER = [202.2, 250.96, 16.3], ID = 'the-odds';
export const story = (w) => w.p.evaluate((id) => { const o = window.one, q = o?.visit?.quests; return { step: q?.step(id)?.id ?? null, bet: q?.chose?.(id, 'bet') ?? null, line: o?.game?.line ?? null, armed: !!o?.game?.armed, coins: o?.visit?.earner?.person?.coins, men: (o?.game?.fight?.foes ?? []).filter((f) => f.den === id && f.alive && !f.yielded).length, goal: o?.mmo?.goal ? { ...o.mmo.goal } : null }; }, ID);
/** he goes there by the corners that a body can take */
export const goes = async (w, what, to, near = 1.6) => {
  const way = await w.p.evaluate((b) => { const g = window.one.game, p = g.fight.nav.path({ ...g.hero.pos }, { x: b[0], y: b[1], z: b[2] }); return p && p.map((q) => [q.x, q.y, q.z]); }, to); if (!w.check(`${what}: there is a way`, !!way)) return false;
  for (const [x, , z] of way) await w.e.walk(x, z, 0.6, 9, { flat: true }); const v = await w.is(); return w.check(`${what}: he is there`, Math.hypot(v.x - to[0], v.z - to[2]) < near && Math.abs(v.y - to[1]) < 0.8, w.text(v));
};
/** from corner to corner by the W key, the way looked at anew all the time, as a person does it */
export const by = async (w, way) => {
  const looks = (v, x, z) => w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(v.x - x, v.z - z));
  for (const [x, z] of way) {
    let v = await w.is(); await looks(v, x, z); await w.p.keyboard.down('KeyW'); for (const end = Date.now() + 9000; Date.now() < end && Math.hypot(x - v.x, z - v.z) > 0.6;) { await w.wait(34); v = await w.is(); await looks(v, x, z); } await w.p.keyboard.up('KeyW');
    if (Math.hypot(x - v.x, z - v.z) > 0.6) w.say(`   not at ${x}, ${z}:`, w.text(v));
  }
  await w.wait(300);
};
/** he presses on through a talk until it is over */
export const hears = async (w, secs = 60) => { const end = Date.now() + secs * 1000, said = new Set(); let s = await story(w); while ((s.line || !s.armed) && Date.now() < end) { if (s.line) said.add(s.line); await w.key('KeyE'); await w.wait(700); s = await story(w); } return { ...s, said: [...said] }; };
/** the word at the counter, pressed */
export const press = async (w, word) => { const v = await w.until((q) => q.use === word, 8); if (!w.check(`one can press "${word}"`, v.use === word, w.text(v))) return false; await w.key('KeyE'); await w.wait(900); return true; };
/** The six at the cupboard, one pair after the other. Whoever is beaten there goes back, as a player would: twice at most, and the walk says so */
export const night = async (w) => {
  const from = Date.now(); let won = 0, downs = 0, s = await story(w), most = s.men;
  while (s.step === 'night' && Date.now() - from < 230_000 && downs < 3) {
    if (!s.men) { await w.wait(300); s = await story(w); continue; }
    most = Math.max(most, s.men); const r = await w.e.fight(20); won += r.won ? 1 : 0; w.say('   a fight', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, answers: r.answers, low: r.low, max: r.max, by: r.by }));
    if (r.down) { downs++; await w.wait(6000); await w.put(COUNTER, w.WEST, 1500); } s = await story(w);
  }
  w.check('the six are beaten, and the story rests', s.step === 'settle', `${JSON.stringify(s)}, ${((Date.now() - from) / 1000).toFixed(0)} s, ${downs} times beaten himself, at most ${most} at once`);
};
/** the slip under the number; and once mission 7 is behind him (here the walk says it is) the other half, put to it */
export const slip = async (w) => {
  await w.put([202.2, 250.96, 16.85], w.WEST, 900); if (!(await press(w, 'Read'))) return; w.check('the slip under the number can be read', /doorman/.test(await w.words(3000)), '');
  await w.p.evaluate(() => { const { quests } = window.one.visit; if (!quests.done('m7')) quests.save.over.push({ id: 'm7', how: 'done' }); }); await w.wait(5000); if (!(await press(w, 'Read'))) return;
  let all = ''; for (let i = 0; i < 14; i++) { await w.wait(500); all += await w.words(3000); } w.check('after mission 7 the other half fits, and its back can be read', /it comes/.test(all) && /For the company's roof/.test(all), '');
};

export default [
  ['way', 150, async (w) => { if (!(await w.arrives('station-road/travel'))) return; await by(w, [[185.9, 16.9], [188.2, 18.3], [189.6, 19.9], [202.4, 20.9], [202.4, 18.6], [202.2, 16.3]]); const v = await w.is(); w.check('he walks from the road up the steps to the counter', Math.hypot(v.x - 202.2, v.z - 16.3) < 1.6 && Math.abs(v.y - 250.96) < 0.4, w.text(v)); }],
  ['talk', 120, async (w) => { await w.put(COUNTER, w.WEST); if (!(await press(w, 'Talk'))) return; const s = await hears(w); w.check('she tells what is in the cupboard', s.step === 'coin' && s.said.length >= 4, JSON.stringify(s)); }],
  ['coin', 90, async (w) => { const was = await story(w); if (!(await press(w, 'Put it in'))) return; const v = await w.until(async () => (await story(w)).bet === 'coin', 6), s = await story(w); w.check('one coin of his is in the tin', s.bet === 'coin' && s.coins === was.coins - 1, `${was.coins} to ${s.coins}, ${w.text(v)}`); await w.wait(4500); const t = await hears(w); w.check('it is Friday, and she says who comes', t.step === 'night' && t.said.length >= 1, JSON.stringify(t)); }],
  ['night', 260, (w) => night(w)],
  ['again', 150, async (w) => { await w.put(COUNTER, w.WEST, 5000); await w.again('at the counter'); const s = await story(w); w.check('it still rests, with his coin in the tin', s.step === 'settle' && s.bet === 'coin', JSON.stringify(s)); await slip(w); }],
  ['back', 120, async (w) => { await w.put(COUNTER, w.WEST); await goes(w, 'from the counter to the road', [186, 250.2, 19.5], 3); }],
];
