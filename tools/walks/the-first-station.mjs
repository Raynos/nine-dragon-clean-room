// Mission 12, The First Station, in the city by real keys: the red doors shut from the supper hall, the knock at the back door, Captain Yip, the telephone, the water gate, the
// white light, Yun, Wen and the cable. In the middle the page is opened again, and he walks away once and comes back. tests/one/m12-hands.ts plays. By script: the save
// (missions 1 to 11 done) and where he stands before the first part, for the drains that lead to the back door belong to mission 11.
const HANDS = 'tests/one/m12-hands.ts', ID = 'm12', KNOCK = [-64.05, 7.25, -93.5], HALL = [-64, 7.25, -55.2];
export const save = 'after-mission-6', as = { level: 12, coins: 600 }, url = '?city=city&stories=all', opens = ['first-station', 'first-station-wheels'], brings = [HANDS];
const now = (w) => w.p.evaluate((id) => { const o = window.one, q = o.visit.quests, h = o.game.hero.pos; return { beat: o.visit.file.mine.live.get('beat')?.at[id] ?? null, step: q.step(id)?.id ?? null, done: q.done(id), x: +h.x.toFixed(1), y: +h.y.toFixed(1), z: +h.z.toFixed(1), hp: Math.round(o.game.fight.fighter.hp) }; }, ID);
const till = async (w, yes, secs) => { const end = Date.now() + secs * 1000; let q = await now(w); while (!yes(q) && Date.now() < end) { await w.wait(200); q = await now(w); } return q; };
const use = async (w, word, secs) => { const v = await w.until((q) => q.use === word, secs); if (!w.check(`"${word}" is offered`, v.use === word, w.text(v))) return false; await w.key('KeyE'); return true; };
const plays = (from, to, secs) => [`${from} to ${to}`, secs + 40, async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays12(); }, w.brings[HANDS]); let was = '', t = {}; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to);
  while (Date.now() < end) { await w.wait(500); t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); } if (t.broke || there()) break; }
  await w.p.evaluate(() => window.him.stop()); w.check(`by keys from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.broke ? ` ${t.broke}` : ''}`);
}];
export default [
  ['shut', 150, async (w) => {
    await w.open(); await w.p.evaluate((id) => { const s = window.one.visit.quests.save; for (let i = 1; i < 12; i++) if (!s.over.some((q) => q.id === `m${i}`)) s.over.push({ id: `m${i}`, how: 'done' }); for (const k of Object.keys(s.on)) if (/^m\d+$/.test(k)) delete s.on[k]; s.over = s.over.filter((q) => q.id !== id); }, ID); await w.again('missions 1 to 11 are done');
    await w.put(HALL, 0, 9000); await w.e.walk(-64, -66, 0.6, 6, { flat: true }); const q = await now(w); w.check('the red doors hold him in the supper hall', q.z > -58.9 && q.y > 7, JSON.stringify(q)); const goal = await w.words(3000); w.check('and he is told to knock at the back door', goal.includes('Knock at the back door'), goal.slice(0, 300));
  }],
  ['knock', 120, async (w) => { await w.put(KNOCK, 0, 4000); if (!(await use(w, 'Knock', 40))) return; const q = await till(w, (s) => s.beat === 'helmets', 30); w.check('the wall is a door, and nothing was loaded', q.beat === 'helmets' && q.step === 'past', JSON.stringify(q)); }],
  plays('helmets', 'doors', 330),
  ['again', 150, async (w) => {
    const at = await now(w); await w.again('the page is opened again at the red doors'); const q = await till(w, (s) => s.beat === at.beat, 60); w.check('he goes on where he was', q.beat === 'doors' && q.step === 'gate', JSON.stringify(q));
  }],
  plays('doors', 'bunks', 260),
  ['away', 200, async (w) => {
    await w.e.walk(-67.5, -2, 1, 40, { flat: true }); await w.e.walk(-75, 12, 1, 25, { flat: true }); await w.put([-58, 13.1, 29], 0, 6000); const q = await now(w), goal = await w.words(3000); w.check('whoever walks away is free, and keeps his place in it', q.beat === 'bunks' && goal.includes('Go back into the supper hall'), `${JSON.stringify(q)} ${goal.slice(0, 200)}`);
    await w.put(HALL, 0, 5000); if (await use(w, 'Go on: The First Station', 40)) { await w.wait(3000); const goal = await w.words(3000); w.check('and it goes on from there', goal.includes('One lamp is on'), goal.slice(0, 200)); }
  }],
  plays('bunks', 'end', 260),
  ['after', 200, async (w) => {
    await w.wait(2000); const s = await now(w); w.check('it is done', s.done && !s.beat, JSON.stringify(s)); await w.again('later'); await w.put(HALL, 0, 9000);
    await w.e.walk(-64, -66, 0.8, 14, { flat: true }); const q = await now(w); w.check('the doors stand open, and he walks in among the wheels', q.z < -62 && Math.abs(q.y - 7.2) < 0.5, JSON.stringify(q));
    await w.e.walk(-64, -54, 0.8, 14, { flat: true }); const b = await now(w); w.check('and back out again', b.z > -57, JSON.stringify(b));
  }],
];
