// Mission 4, The Show, in the city by real keys: up to the roof beside the theatre, the table, the glide down the gorge, the stair of the Drowned Market, Madam Rain; and in the
// evening the red door, the store behind the stage, the coat, eighty-eight out. In between the page is opened again twice, and he walks away once and comes back.
// tests/one/m4-hands.ts plays. By script: the save (missions 1 to 3 done), where he stands before the first part, and the way home from the market, which is the city's own.
const HANDS = 'tests/one/m4-hands.ts', ID = 'm4', TERRACE = [166.8, 192.1, 51.6], /** round the theatre's front */ CORNER = [158, 34], ROOF_DOOR = [160.5, 192.1, 26.6], DOOR = [170.42, 192.8, 48.23], AWAY = [212, 192.3, 20];
export const save = 'after-mission-6', as = { level: 5, coins: 200 }, url = '?city=city&stories=all', opens = ['red-door', 'drowned-market'], brings = [HANDS];
const now = (w) => w.p.evaluate((id) => { const o = window.one, q = o.visit.quests, h = o.game.hero.pos; return { beat: o.visit.file.mine.live.get('beat')?.at[id] ?? null, /* (in the free city something is always `playing`. While nothing of this mission is, the tracker sends him somewhere in its own words) */ on: !/Go back to|Go back down into|Go home, and knock|Go up to the table/.test([...document.querySelectorAll('.mmo-track')].map((e) => e.innerText).join(' ')), step: q.step(id)?.id ?? null, done: q.done(id), x: +h.x.toFixed(1), y: +h.y.toFixed(1), z: +h.z.toFixed(1), hp: Math.round(o.game.fight.fighter.hp) }; }, ID);
const till = async (w, yes, secs) => { const end = Date.now() + secs * 1000; let q = await now(w); while (!yes(q) && Date.now() < end) { await w.wait(200); q = await now(w); } return q; };
const use = async (w, word, secs) => { const v = await w.until((q) => q.use === word, secs); if (!w.check(`"${word}" is offered`, v.use === word, w.text(v))) return false; await w.key('KeyE'); return true; };
const plays = (from, to, secs) => [`${from} to ${to}`, secs + 40, async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays4(); }, w.brings[HANDS]); let was = '', t = {}; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to);
  while (Date.now() < end) { await w.wait(500); t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); } if (t.broke || there()) break; /* (nothing is played at all: the part before it did not come to it, and waiting shows no more) */ if (!t.beat && !Object.keys(t.tries).length && Date.now() > end - secs * 1000 + 40_000) break; }
  await w.p.evaluate(() => window.him.stop()); /* (by day it is over as he turns away from her, and the beat after it is the one that waits for him at home) */ w.check(`by keys from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.broke ? ` ${t.broke}` : ''}`);
}];
export default [
  ['begins', 200, async (w) => {
    await w.open(); await w.p.evaluate((id) => { const s = window.one.visit.quests.save; s.over = s.over.filter((q) => !/^m\d+$/.test(q.id)); for (let i = 1; i < 4; i++) s.over.push({ id: `m${i}`, how: 'done' }); for (const k of Object.keys(s.on)) if (/^m\d+$/.test(k) || k === id) delete s.on[k]; }, ID); await w.again('missions 1 to 3 are done');
    await w.put(TERRACE, 0, 9000); const goal = await w.words(3000); w.check('he is told to go up to the table', goal.includes('Go up to the table on the roof beside the theatre'), goal.slice(0, 300));
    await w.e.walk(CORNER[0], CORNER[1], 0.9, 30, { flat: true }); await w.e.walk(ROOF_DOOR[0], ROOF_DOOR[2], 0.9, 30, { flat: true }); if (!(await use(w, 'Go to Roof homes', 20))) return; const up = await till(w, (s) => s.y > 222.5, 30); w.check('the door beside the theatre leads him up to the homes on the roof', up.y > 222.5, JSON.stringify(up)); await w.wait(1500); await w.e.walk(155, 9, 0.9, 30, { flat: true }); await w.e.walk(158.4, 16.2, 0.9, 30, { flat: true });
    if (!(await use(w, 'Sit down with them', 40))) return; const q = await till(w, (s) => s.on, 30); w.check('it begins where he stands, and nothing was loaded', q.on && q.step === 'glide', JSON.stringify(q));
  }],
  plays('addresses', 'queue', 240),
  plays('queue', 'left-boot', 300),
  ['again by day', 150, async (w) => { /* (the beat has just set him down before her, and where he stands is kept once a second) */ await w.wait(2000); await w.again('the page is opened again before Madam Rain'); const q = await till(w, (s) => (s.beat === 'left-boot' || s.beat === 'rain') && s.on, 60); w.check('he goes on where he was, in the hall', q.on && q.step === 'rain' && q.y < 70, JSON.stringify(q)); }],
  plays('left-boot', 'list', 330),
  plays('list', 'home', 160),
  ['home', 200, async (w) => {
    const goal = await w.words(3000), a = await now(w); w.check('after the list his way is his own, and he is told where to go', goal.includes('Go home, and knock at the red door') && !a.on && a.step === 'home', `${JSON.stringify(a)} ${goal.slice(0, 200)}`);
    await w.put(DOOR, 0, 9000); if (!(await use(w, 'Knock', 40))) return; const q = await till(w, (s) => s.on && s.beat === 'favour', 40); w.check('the evening begins', q.beat === 'favour' && /^(in|stage)$/.test(q.step), JSON.stringify(q));
  }],
  plays('favour', 'stream', 240),
  ['away', 160, async (w) => {
    /* (the beat has just begun, and would put him to its own place) */ await w.wait(5000); await w.put(AWAY, 0, 6000); const a = await till(w, (s) => !s.on, 20); w.check('he walks away from the door, and it is not over', !a.on && /^(in|stage)$/.test(a.step) && a.beat === 'stream', JSON.stringify(a)); await w.put(DOOR, 0, 6000); if (!(await use(w, 'Go on: The Show', 40))) return; const q = await till(w, (s) => s.on, 30); w.check('and goes on where he was', q.on && q.beat === 'stream', JSON.stringify(q));
  }],
  plays('stream', 'backstage', 300),
  plays('backstage', 'count-out', 300),
  ['again by night', 150, async (w) => { await w.again('the page is opened again as they come out'); const q = await till(w, (s) => s.beat === 'count-out' && s.on, 60); w.check('he goes on where he was, at the door', q.on && q.step === 'out', JSON.stringify(q)); }],
  plays('count-out', 'end', 280),
  ['after', 120, async (w) => { await w.wait(2000); const s = await now(w); w.check('it is done', s.done && !s.beat, JSON.stringify(s)); /* (where he stands is kept once a second) */ await w.wait(2000); await w.again('later'); const q = await now(w); w.check('and stays so', q.done && Math.hypot(q.x - s.x, q.z - s.z) < 3, JSON.stringify(q)); }],
];
