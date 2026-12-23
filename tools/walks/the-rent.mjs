// Mission 2, The Rent, in the city by real keys, from the stair of the Night Market on. Each part goes on where the one before it ended, so the whole of it is one walk.
// tests/one/m2-keys.ts plays. The mission is still shut to players: `stories=all`. No picture is drawn.
const HANDS = 'tests/one/m2-keys.ts', URL = '?city=city&stories=all';
export const save = 'night-market', brings = [HANDS];
const story = (w) => w.p.evaluate(() => { const o = window.one, q = o?.visit?.quests; return { beat: o?.visit?.file.mine.live.get('beat')?.at.m2 ?? null, step: q?.step('m2')?.id ?? null, done: !!q?.done('m2'), talking: !!o?.words?.talking, plays: !!o?.playing, black: o?.playing?.black ?? null }; });
/** (until it opens, a mission that isn't in the city yet is refused there) */ const lets = (w) => w.p.evaluate(() => { window.one.visit.quests.elsewhere = () => false; });
const plays = (from, to, secs) => [`${from} to ${to}`, secs + 40, async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[HANDS]); let was = '', t = {}, men = '', n = 0; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to);
  const IS = () => { const g = window.one.game, f = (v) => v.toFixed(1), h = g.hero.pos, near = g.fight.foes.filter((x) => x.awake && Math.hypot(x.pos.x - h.x, x.pos.z - h.z) < 14); return `he ${f(h.x)} ${f(h.y)} ${f(h.z)} ${g.hero.st} ${g.hero.hold?.id ?? ''}, ${window.one.playing?.offer?.text ?? ''} ${window.one.playing?.prompt?.text ?? ''}; ${near.map((x) => `${x.id}${x.alive ? '' : ' dead'} ${Math.round(x.hp)}`).join(', ')}`; };
  while (Date.now() < end) { await w.wait(500); if (n++ % 6 === 0) { const is = await w.p.evaluate(IS); if (is !== men) w.say(`      ${(men = is)}`); } t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); } if (t.broke || there()) break; }
  await w.p.evaluate(() => window.him.stop()); w.check(`by keys from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.broke ? ` ${t.broke}` : ''}`);
}];
export default [
  ['Yun', 180, async (w) => {
    if (!(await w.open(URL))) return; await lets(w); const v = await w.until((q) => /The Rent|Yun/.test(q.use ?? ''), 40); if (!w.check('Yun waits by the stair', /The Rent|Yun/.test(v.use ?? ''), w.text(v))) return;
    await w.key('KeyE'); const from = Date.now(); let s = await story(w); while (s.beat !== 'carried' && Date.now() - from < 90_000) { await w.wait(200); s = await story(w); if (typeof s.black === 'string') w.black = s.black; } w.check('her words stand on the black', !!w.black, w.black); w.check('she has him on her back at the foot of the wall', s.beat === 'carried' && s.step === 'climb', `${((Date.now() - from) / 1000).toFixed(1)} s, ${JSON.stringify(s)}`);
  }],
  plays('carried', 'view', 200),
];
