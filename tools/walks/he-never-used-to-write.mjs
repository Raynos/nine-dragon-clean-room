// He Never Used to Write, by keys and whole, once with each answer: the talk on the landing, the postman's round over two floors, the fourth box, the choice, her
// mat, the first pay. The missions before it are marked as done in the page, because nobody can play to the seventh yet.
export const save = 'after-mission-6', url = '?city=city&stories=all', opens = ['coffin-row'];
const ID = 'he-never-used-to-write', WHO = 'postman-hui', LANDING = [-86.2, 158.65, -86.6];
/** his way, corner by corner */
const WAY = [[-85.05, -97.5], [-84.7, -109.5], [-84.25, -113.9], [-84.5, -121.9], [-90, -122.5], [-101, -122.5], [-101, -117.5], [-99.5, -117.5], [-99.5, -122.5], [-101, -122.5], [-101, -117.5], [-99.5, -117.5], [-99.5, -122.5], [-84.5, -122.4], [-83.7, -117], [-83.9, -112.4], [-84.45, -103.5], [-84.95, -95], [-85.1, -90], [-85.85, -86]];
const now = (w) => w.p.evaluate(([id, who]) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1); let post = null; for (const e of o.game.extras) if (e.shown?.has?.(who)) { const p = e.get(who).pos; post = [r(p.x), r(p.y), r(p.z)]; }
  return { at: [r(h.x), r(h.y), r(h.z)], post, step: q.save.on[id] ?? null, shown: [...o.game.extras].flatMap((e) => (e.shown ? [...e.shown] : [])), talk: o.words.talking, line: o.words.line, use: o.playing?.use?.()?.word ?? null, xp: o.visit.earner.total, coins: o.visit.earner.person.coins, /* (the notes of what he was paid name the story too, stay in the page and fade: they are not the log) */ log: [...document.querySelectorAll('*')].some((e) => !e.children.length && e.textContent.includes('He Never Used to Write') && !e.closest('.old, .mmo-toast')), foes: o.game.fight.foes.filter((f) => f.awake).length };
}, [ID, WHO]);
const said = (v) => JSON.stringify({ ...v, shown: undefined }), listens = async (w, most = 40) => { for (let i = 0; i < most && (await now(w)).talk; i++) { await w.key('Enter'); await w.wait(400); } };
const until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 4 && !yes(v); i++) { await w.wait(250); v = await now(w); } return v; };

let there = false;
const plays = (key, what) => async (w) => {
  if (!there) { if (!(await w.open())) return; there = true; }
  await w.p.evaluate((id) => { const { quests: q, won } = window.one.visit; for (const m of ['m5', 'm6', 'm7']) if (!q.done(m)) q.save.over.push({ id: m, how: 'done' }); q.save.over = q.save.over.filter((x) => x.id !== id); for (const k of Object.keys(q.save.chose)) if (k.startsWith(`${id}.`)) delete q.save.chose[k]; delete q.save.on[id]; delete q.save.past[id]; void won; }, ID);
  await w.put(LANDING, w.SOUTH, 1500); let v = await until(w, (x) => x.shown.includes('mrs-ko'), 40); for (let i = 0; i < 5 && Math.abs(v.at[1] - 158.6) > 0.6; i++) { await w.put(LANDING, w.SOUTH, 1500); v = await now(w); }
  if (!w.check('she sits on the landing', v.shown.includes('mrs-ko'), said(v))) return; const was = v;
  await w.e.walk(-86.7, -83.5, 0.35, 5); v = await until(w, (x) => x.use === 'Talk', 5); if (!w.check('she can be spoken to', v.use === 'Talk', said(v))) return;
  await w.key('KeyE'); await w.wait(1500); w.check('she speaks', (await now(w)).talk); await listens(w); v = await until(w, (x) => x.step === 'round', 5); if (!w.check('he has the round to do', v.step === 'round', said(v))) return;
  await w.e.walk(-86, -89, 0.6, 4); for (const [n, [x, z]] of WAY.entries()) { await w.e.walk(x, z, 0.7, 7); v = await now(w); if (n % 5 === 0) w.say(`   corner ${n}:`, said(v)); if (v.step !== 'round') break; }
  v = await until(w, (x) => x.step === 'hui' && x.talk, 25); if (!w.check('he keeps up to the fourth box, and the postman speaks', v.step === 'hui' && v.talk, said(v))) return;
  for (let i = 0; i < 25 && (await now(w)).line !== null; i++) { await w.key('Enter'); await w.wait(400); }
  /* (held in small steps: one long wait is a burst of pictures, and the talk counts no time in it) */ await w.p.keyboard.down(key); for (let i = 0; i < 95; i++) await w.wait(17); await w.p.keyboard.up(key); await w.wait(1500); const chose = await w.p.evaluate((id) => window.one.visit.quests.chose(id, 'hui'), ID); w.check(`his answer is kept: ${what}`, chose === what, String(chose));
  await listens(w); await w.wait(4000); v = await now(w); w.say('   after it:', said(v)); await listens(w); v = await until(w, (x) => x.xp > was.xp, 25); await w.wait(5000); v = await now(w);
  w.check('the first part is paid', v.xp > was.xp && v.coins > was.coins, `${v.xp - was.xp} xp, ${v.coins - was.coins} coins`); w.check('the log shows no step he can\'t do', !v.log, said(v));
};
/** her son: from the First Station's stop along the west table to its first gap, by keys; he writes; and with his letter up to her mat. Between the two mission 13 is marked as done */
const bottom = async (w) => {
  if (!there) { if (!(await w.open())) return; there = true; }
  await w.p.evaluate((id) => { const { quests: q } = window.one.visit; for (let n = 5; n <= 12; n++) { delete q.save.on[`m${n}`]; if (!q.done(`m${n}`)) q.save.over.push({ id: `m${n}`, how: 'done' }); } q.save.over = q.save.over.filter((x) => x.id !== id && x.id !== 'm13'); q.save.past[id] = ['landing', 'round', 'hui', 'tell']; q.save.chose[`${id}.hui`] = 'tell'; q.save.on[id] = 'boy'; q.save.carry = q.save.carry.filter((x) => x !== 'ko-boys-letter'); q.track(id); }, ID);
  if (!(await w.arrives('first-station/stop'))) return; let v = await until(w, (x) => x.log && x.shown.includes('ko-boy'), 40); w.check('the log says whom to look for, and he is there', v.log && v.shown.includes('ko-boy'), said(v)); const was = v;
  for (const [x, z] of [[-67.5, -8.5], [-67.5, -34], [-68.6, -34.2]]) await w.e.walk(x, z, 0.5, 14); v = await until(w, (x) => x.use === 'Ask for Ko', 6); if (!w.check('he can be asked', v.use === 'Ask for Ko' && v.step === 'boy', said(v))) return;
  await w.key('KeyE'); v = await until(w, (x) => x.step === 'letter', 15); await w.wait(1500); v = await now(w); w.check('he has his letter and is paid for the way', v.step === 'letter' && v.xp > was.xp && (await w.p.evaluate(() => window.one.visit.quests.save.carry.includes('ko-boys-letter'))), said(v)); w.check('until mission 13 is over nothing asks for more', !v.log, said(v));
  await w.p.evaluate(() => { const { quests: q } = window.one.visit; delete q.save.on.m13; q.save.over.push({ id: 'm13', how: 'done' }); }); await w.put(LANDING, w.SOUTH, 1500); v = await until(w, (x) => x.shown.includes('mrs-ko') && x.log, 40); for (let i = 0; i < 5 && Math.abs(v.at[1] - 158.6) > 0.6; i++) { await w.put(LANDING, w.SOUTH, 1500); v = await now(w); } const then = v;
  if (!w.check('she is on the landing, and the log leads to her', v.shown.includes('mrs-ko') && v.log, said(v))) return; await w.e.walk(-86.7, -83, 0.35, 5); v = await until(w, (x) => x.use === 'Talk', 6); if (!w.check('she can be given it', v.use === 'Talk', said(v))) return;
  await w.key('KeyE'); await w.wait(1200); w.check('she reads it', (await now(w)).talk, said(await now(w))); await listens(w); await w.wait(4000); v = await now(w);
  if (v.log) w.say('   his name stands in:', await w.p.evaluate(() => [...document.querySelectorAll('*')].filter((e) => !e.children.length && e.textContent.includes('He Never Used to Write') && !e.closest('.old, .mmo-toast')).map((e) => { const l = []; for (let x = e; x && x !== document.body; x = x.parentElement) l.push(x.className || x.tagName); return `${l.join(' < ')}: ${e.textContent.slice(0, 80)}`; }).join(' | ')));
  w.check('it is over, and paid', await w.p.evaluate((id) => window.one.visit.quests.done(id), ID) && v.xp > then.xp && v.coins > then.coins && !v.log, said(v));
};
export default [['tell her', 200, plays('Digit1', 'tell')], ['keep writing', 200, plays('Digit2', 'write')], ['the bottom', 200, bottom]];
