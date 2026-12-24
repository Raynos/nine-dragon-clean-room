// Mission 1, One Hand, in the city by real keys, as a new player meets it: from the lookout before the gate into the car, over the roof and the other car, and down
// into the Night Market. Each part goes on where the one before it ended, so the whole of it is one walk. tests/one/m1-keys.ts plays. No picture is drawn.
const HANDS = 'tests/one/m1-keys.ts', LOOKOUT = [-8.9, 249.05, 76.4];
export const brings = [HANDS];
const story = (w) => w.p.evaluate(() => { const o = window.one, q = o?.visit?.quests; return { beat: o?.visit?.file.mine.live.get('beat')?.at.m1 ?? null, step: q?.step('m1')?.id ?? null, done: !!q?.done('m1'), talking: !!o?.words?.talking }; });
const plays = (from, to, secs) => [`${from} to ${to}`, secs + 40, async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[HANDS]); let was = '', t = {}; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to);
  /* (each second who is alive, where, and in what state, as long as that changes: a beat that never ends says why) */ const MEN = () => { const g = window.one.game, f = (v) => v.toFixed(1), h = g.hero.pos; return `he ${f(h.x)} ${f(h.y)} ${f(h.z)} ${g.hero.st}, fighting ${g.fight.fighting}; ${g.fight.foes.map((x) => `${x.id}${x.alive ? '' : ' dead'}${x.line?.held ? ' hangs' : ''}${x.yielded ? ' yielded' : ''}${x.awake ? '' : ' asleep'} ${x.st} ${f(x.pos.x)} ${f(x.pos.y)} ${f(x.pos.z)}`).join('; ')}`; }; let men = '', n = 0;
  while (Date.now() < end) { await w.wait(500); if (n++ % 2 === 0) { const is = await w.p.evaluate(MEN); if (is !== men) w.say(`      ${(men = is)}`); } t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); } if (t.broke || there()) break; }
  await w.p.evaluate(() => window.him.stop()); w.check(`by keys from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.broke ? ` ${t.broke}` : ''}`);
}];
export default [
  ['the lookout', 150, async (w) => {
    if (!(await w.open('?city=city'))) return; await w.put(LOOKOUT, w.SOUTH + Math.PI, 1500); const v = await w.until((q) => q.use === 'Get in', 30); if (!w.check('one can get in', v.use === 'Get in', w.text(v))) return;
    const goal = await w.words(3000); w.check('the first goal leads him to the car', goal.includes('Get into the cable car') && goal.includes('Make her use both hands') && !goal.includes('Get up to the roof'), goal.slice(0, 200));
    await w.key('KeyE'); const end = Date.now() + 30_000; let s = await story(w); while (!s.talking && Date.now() < end) { await w.wait(200); s = await story(w); } if (!w.check('they talk in the car, and nothing was loaded', s.beat === 'bucket' && s.talking && s.step === 'roof', JSON.stringify(s))) return;
    for (const code of ['Escape', 'KeyP']) { await w.key(code); await w.wait(600); const words = await w.words(3000); w.check(`${code} opens the menu in the middle of the talk`, /Resume|Go on|Settings/.test(words), words.slice(0, 160)); await w.key('Escape'); await w.wait(600); }
  }],
  plays('the talk', 'three', 90), plays('three', 'gap', 240), plays('gap', 'ten', 90), plays('ten', 'fight', 200), plays('fight', 'wreck', 150), plays('wreck', 'end', 260),
  ['the hall when it is over', 40, async (w) => {
    const s = await story(w); w.check('One Hand is done', s.done, JSON.stringify(s)); await w.wait(3000); const v = await w.is(); w.check('he stands in the Night Market', Math.abs(v.y - 226) < 1 && v.hp > 0, w.text(v));
    const from = [v.x, v.z]; await w.p.keyboard.down('KeyS'); await w.wait(1200); await w.p.keyboard.up('KeyS'); const n = await w.is(); w.check('and can walk on', Math.hypot(n.x - from[0], n.z - from[1]) > 1.5, w.text(n));
  }],
];
