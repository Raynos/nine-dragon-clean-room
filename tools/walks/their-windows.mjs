// Mission 16, Their Windows, in the city by real keys: over the Kite Roofs, Siu, the cable, the steel door, the painted sun; the way back is his own; and nine o'clock beside
// Zhen. In between the page is opened again, and he walks away once and comes back. tests/one/m16-hands.ts plays. By script: the save (missions 1 to 15 done), where he stands
// before the first part, and the way from the ledge back to the deck, which is the city's own.
const HANDS = 'tests/one/m16-hands.ts', ID = 'm16', START = [175.7, 404.3, -155.4], LEDGE = [-174, 353.2, -167.4], DECK = [179.6, 421, -174.6], AWAY = [173.4, 395.1, -118];
export const save = 'after-mission-6', as = { level: 16, coins: 600 }, url = '?city=city&stories=all', opens = ['kite-roofs', 'steel-door'], brings = [HANDS];
const now = (w) => w.p.evaluate((id) => { const o = window.one, q = o.visit.quests, h = o.game.hero.pos; return { beat: o.visit.file.mine.live.get('beat')?.at[id] ?? null, step: q.step(id)?.id ?? null, done: q.done(id), x: +h.x.toFixed(1), y: +h.y.toFixed(1), z: +h.z.toFixed(1), hp: Math.round(o.game.fight.fighter.hp) }; }, ID);
const till = async (w, yes, secs) => { const end = Date.now() + secs * 1000; let q = await now(w); while (!yes(q) && Date.now() < end) { await w.wait(200); q = await now(w); } return q; };
const use = async (w, word, secs) => { const v = await w.until((q) => q.use === word, secs); if (!w.check(`"${word}" is offered`, v.use === word, w.text(v))) return false; await w.key('KeyE'); return true; };
const plays = (from, to, secs) => [`${from} to ${to}`, secs + 40, async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays16(); }, w.brings[HANDS]); let was = '', t = {}; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to);
  while (Date.now() < end) { await w.wait(500); t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); } if (t.broke || there()) break; }
  await w.p.evaluate(() => window.him.stop()); w.check(`by keys from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.broke ? ` ${t.broke}` : ''}`);
}];
export default [
  ['begins', 150, async (w) => {
    await w.open(); await w.p.evaluate((id) => { const s = window.one.visit.quests.save; for (let i = 1; i < 16; i++) if (!s.over.some((q) => q.id === `m${i}`)) s.over.push({ id: `m${i}`, how: 'done' }); for (const k of Object.keys(s.on)) if (/^m\d+$/.test(k)) delete s.on[k]; s.over = s.over.filter((q) => q.id !== id); }, ID); await w.again('missions 1 to 15 are done');
    await w.put(START, 0, 9000); const goal = await w.words(3000); w.check('he is told to climb on to the roofs', goal.includes('Climb on to the roofs'), goal.slice(0, 300)); if (!(await use(w, 'Go after the lift', 40))) return; const q = await till(w, (s) => s.beat === 'ridge', 30); w.check('it begins where he stands, and nothing was loaded', q.beat === 'ridge' && q.step === 'lift', JSON.stringify(q));
  }],
  plays('ridge', 'siu', 260),
  ['again', 150, async (w) => { /* (Siu is after him while the page loads, and may push him: so the same roof, and not the same half metre) */ const was = await w.is(); if (!(await w.open())) return; const q = await till(w, (s) => s.beat === 'siu' && s.y > 422, 60), is = await w.is(); w.check('the page is opened again before Siu: he goes on where he was, on the ridge, alive', q.beat === 'siu' && q.y > 422 && is.hp > 0 && Math.hypot(is.x - was.x, is.z - was.z) < 8, `${JSON.stringify(q)} was ${w.text(was)} is ${w.text(is)}`); w.check('level, coins and experience are his', is.level === was.level && is.coins === was.coins && is.xp === was.xp, `${was.level} ${was.coins} ${was.xp}, now ${is.level} ${is.coins} ${is.xp}`); }],
  plays('siu', 'cable', 260),
  plays('cable', 'beach', 260),
  plays('beach', 'count', 200),
  ['between', 200, async (w) => {
    const q = await till(w, (s) => s.x > -178, 30), goal = await w.words(3000); w.check('after the sun he stands on the ledge again, and his way is his own', q.step === 'ridge' && q.beat === 'count' && Math.abs(q.y - LEDGE[1]) < 1, `${JSON.stringify(q)} ${goal.slice(0, 200)}`);
    await w.e.walk(-172.6, -164, 0.8, 12, { flat: true }); const m = await now(w); w.check('he can walk about there', Math.hypot(m.x - q.x, m.z - q.z) > 1.5, JSON.stringify(m)); /* (where he stands is kept once a second) */ await w.wait(2500); await w.again('later'); await w.put(AWAY, 0, 6000); const a = await now(w); w.check('and in the city, on the same step', a.step === 'ridge' && a.beat === 'count', JSON.stringify(a));
    await w.put(DECK, 0, 9000); await w.e.walk(179.9, -172, 0.6, 12, { flat: true }); if (!(await use(w, 'Stand beside her', 40))) return; const c = await till(w, (s) => s.beat === 'count', 10); w.check('she has waited for him', c.beat === 'count', JSON.stringify(c));
  }],
  plays('count', 'end', 200),
  ['after', 120, async (w) => { await w.wait(2000); const s = await now(w); w.check('it is done', s.done && !s.beat, JSON.stringify(s)); await w.again('later'); const q = await now(w); w.check('and stays so', q.done, JSON.stringify(q)); }],
];
