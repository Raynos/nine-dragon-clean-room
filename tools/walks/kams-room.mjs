// The second part of The Man in the Tank, by keys, as a player has it: at level 6 it rests, off his list; at level 7 it comes by itself. From the woman with the kettle round the pier to the stair door in the cooks' row, up into Kam's room, the coil of line
// and the slip under the lamp, Kam with his two buckets, the pay, and out again. The story's first part is marked as done in the page; no mission is, and nothing is forced open.
export const save = 'after-mission-6', url = '?city=city', as = { level: 6 };
const ID = 'the-man-in-the-tank', FROM = [-184.4, 250.1, -2], STREET = [[-184.4, -13], [-181.2, -14.4], [-180.8, -18.3]], O = [-185.2, -22.5];
const now = (w) => w.p.evaluate((id) => { const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1); return { at: [r(h.x), r(h.y), r(h.z)], step: q.save.on[id] ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: o.words.talking, line: o.words.line, use: o.playing?.use?.()?.word ?? null, xp: o.visit.earner.total, coins: o.visit.earner.person.coins }; }, ID);
const said = (v) => JSON.stringify({ ...v, shown: undefined }), until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await w.wait(250); v = await now(w); } return v; };
/** its last part, once the first two are over and mission 13 is done: the register in the First Station, then what he says to her on the stair (`key`: the first or the second option) */
const last = (key, what) => async (w) => {
  if (!(await w.open())) return; let v; const chose = () => w.p.evaluate((id) => window.one.visit.quests.chose(id, 'stair'), ID), over = () => w.p.evaluate((id) => window.one.visit.quests.done(id), ID);
  const listens = async () => { for (let i = 0; i < 40 && (await now(w)).talk && (await now(w)).line !== null; i++) { await w.key('Enter'); await w.wait(400); } };
  await w.p.evaluate((id) => { const { quests: q, earner } = window.one.visit; for (let i = 0; i < 4000 && earner.person.level < 13; i++) earner.take({ xp: 50, coins: 0 }); for (let n = 1; n <= 13; n++) { const m = `m${n}`; delete q.save.on[m]; if (!q.done(m)) q.save.over.push({ id: m, how: 'done' }); }
    q.save.over = q.save.over.filter((x) => x.id !== id); delete q.save.chose[`${id}.stair`]; /* (what he has looked at once stays looked at, and this save has read the register in the part before) */ { const { save } = window.one.visit.looked; save.at = save.at.filter((x) => x !== 'station-register'); } q.save.past[id] = ['kettle', 'tank', 'page', 'line', 'kam']; q.save.on[id] = 'register'; q.track(id); }, ID);
  if (!(await w.arrives('first-station/stop'))) return; await w.put([-70.5, 7.4, -28.6], w.WEST ?? w.SOUTH, 2500); v = await until(w, (x) => x.shown.includes('register-clerk'), 40); if (!w.check('the clerk stands at the register', v.shown.includes('register-clerk'), said(v))) return;
  await w.e.walk(-71.9, -28.8, 0.35, 6); v = await until(w, (x) => x.use === 'Ask for Kam', 6); if (!w.check('he can ask for Kam', v.use === 'Ask for Kam', said(v))) return;
  await w.key('KeyE'); v = await until(w, (x) => x.step === 'stair', 20); if (!w.check('he has heard where they are', v.step === 'stair', said(v))) return;
  if (!(await w.arrives('kitchen-line/stop'))) return; await w.put([-168.6, 250.1, 3.2], w.SOUTH, 3000); v = await until(w, (x) => x.shown.includes('kettle-woman'), 40); if (!w.check('she is on the stair, and Kam is not', v.shown.includes('kettle-woman') && !v.shown.includes('kam'), said(v))) return; const was = v;
  await w.e.walk(-169.4, 2.2, 0.35, 6); v = await until(w, (x) => x.use === 'Talk', 6); if (!w.check('she can be spoken to', v.use === 'Talk', said(v))) return;
  await w.key('KeyE'); await w.wait(1500); w.check('she speaks', (await now(w)).talk, said(await now(w))); await listens();
  await w.p.keyboard.down(key); for (let i = 0; i < 95; i++) await w.wait(17); await w.p.keyboard.up(key); await w.wait(1500); if (!w.check(`his answer is kept: ${what}`, (await chose()) === what, String(await chose()))) return; await listens();
  if (what === 'kept') {
    v = await until(w, (x) => x.step === 'kept' && x.shown.includes('kam') && !x.shown.includes('kettle-woman'), 15); w.check('she has gone in, and Kam comes', v.shown.includes('kam') && !v.shown.includes('kettle-woman'), said(v));
    v = await until(w, (x) => x.use === 'Talk', 25); if (!w.check('Kam can be spoken to', v.use === 'Talk', said(v))) return; await w.key('KeyE'); await w.wait(1200); w.check('they speak', (await now(w)).talk, said(await now(w))); await listens();
  }
  await w.wait(3000); v = await now(w); w.check('it is over, and paid', (await over()) && v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins, ${said(v)}`);
  const seen = new Set(); for (let i = 0; i < 100 && !(seen.size && !(await now(w)).shown.includes('kam')); i++) { v = await now(w); if (v.shown.includes('kam')) seen.add('kam'); if (v.line) seen.add(v.line); await w.wait(250); }
  v = await now(w); w.check(what === 'told' ? 'Kam came to her shut door, and left' : 'Kam goes to find them', seen.has('kam') && !v.shown.includes('kam'), `${[...seen].join(' ')}, ${said(v)}`);
};
export default [['register then her', 170, last('Digit1', 'told')], ['register then Kam', 170, last('Digit2', 'kept')], ['up the stair and round his room', 170, async (w) => {
  if (!(await w.open())) return;
  await w.p.evaluate((id) => { const { quests: q } = window.one.visit; q.save.over = q.save.over.filter((x) => x.id !== id); q.save.on[id] = 'line'; q.save.past[id] = ['kettle', 'tank', 'page']; }, ID);
  const listed = () => w.p.evaluate((id) => window.one.visit.quests.live().some((t) => t.quest.id === id), ID), level = () => w.p.evaluate(() => window.one.visit.earner.person.level);
  await w.put(FROM, w.SOUTH, 3000); w.check('at level 6 it is not on his list', (await level()) === 6 && (await listed()) === false, `level ${await level()}, listed ${await listed()}`);
  await w.p.evaluate(() => { const { earner } = window.one.visit; for (let i = 0; i < 400 && earner.person.level < 7; i++) earner.take({ xp: 50, coins: 0 }); }); await w.wait(2500); w.check('at level 7 it is', (await level()) === 7 && (await listed()) === true, `level ${await level()}, listed ${await listed()}`);
  let v = await until(w, (x) => x.shown.includes('kettle-woman'), 40); const was = v; if (!w.check('the story is there, and Kam is not in the street', v.shown.includes('kettle-woman') && !v.shown.includes('kam'), said(v))) return;
  for (const [x, z] of STREET) await w.e.walk(x, z, 0.5, 9); v = await until(w, (x) => x.use === 'Go up', 5); if (!w.check('his door can be opened', v.use === 'Go up', said(v))) return;
  await w.key('KeyE'); v = await until(w, (x) => x.at[1] > 270, 8); if (!w.check('he is up in the room', v.at[1] > 270, said(v))) return; await w.wait(1200);
  await w.e.walk(O[0] + 0.7, O[1] + 0.35, 0.35, 5); await w.e.walk(O[0] - 2, O[1] + 0.4, 0.35, 6); v = await until(w, (x) => x.use === 'Look', 3); if (!w.check('there is something to look at', v.use === 'Look', said(v))) return;
  for (let i = 0; i < 4 && v.step === 'line'; i++) { await w.key('KeyE'); await w.wait(4600); v = await now(w); w.say(`   look ${i + 1}:`, said(v)); if (v.step === 'line' && v.use !== 'Look') { await w.e.walk(O[0] - 1.35, O[1] + 0.45, 0.3, 4); v = await now(w); } }
  v = await until(w, (x) => x.step === 'kam', 4); if (!w.check('he has found what tells it', v.step === 'kam' || v.step === 'register', said(v))) return;
  v = await until(w, (x) => x.talk, 10); if (!w.check('Kam comes in, and speaks', v.talk && v.shown.includes('kam'), said(v))) return; for (let i = 0; i < 40 && (await now(w)).talk; i++) { await w.key('Enter'); await w.wait(400); }
  v = await until(w, (x) => x.xp > was.xp, 10); w.check('this part is paid', v.xp > was.xp, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`);
  await w.e.walk(O[0] + 0.7, O[1] + 0.4, 0.35, 5); await w.e.walk(O[0] + 2.1, O[1] + 1.5, 0.35, 6); v = await until(w, (x) => x.use === 'Go down', 4); if (!w.check('the way out is offered', v.use === 'Go down', said(v))) return;
  await w.key('KeyE'); v = await until(w, (x) => x.at[1] < 252, 8); w.check('he stands in the street again', v.at[1] < 252, said(v));
}]];
