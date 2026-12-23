// Mission 3, The Door, in the city by real keys, from the foot of the last flight but one under Red Door to the knock at the new door. Each part goes on where the one before it ended,
// so the whole of it is one walk; in the middle the page is shut and opened again. tests/one/m3-keys.ts plays. The mission is still shut to players: `stories=all`. No picture is drawn.
const HANDS = 'tests/one/m3-keys.ts', URL = '?city=city&stories=all';
export const save = 'after-mission-2', brings = [HANDS];
const story = (w) => w.p.evaluate(() => { const o = window.one, q = o?.visit?.quests; return { beat: o?.visit?.file.mine.live.get('beat')?.at.m3 ?? null, step: q?.step('m3')?.id ?? null, done: !!q?.done('m3'), talking: !!o?.words?.talking }; });
/** (until it opens, a mission that isn't in the city yet is refused there) */ const lets = (w) => w.p.evaluate(() => { window.one.visit.quests.elsewhere = () => false; });
const plays = (from, to, secs) => [`${from} to ${to}`, secs + 40, async (w) => {
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[HANDS]); let was = '', t = {}, men = '', n = 0, off = 0, lost = ''; const end = Date.now() + secs * 1000, there = () => (to === 'end' ? t.over : t.beat === to);
  const MEN = () => { const g = window.one.game, f = (v) => v.toFixed(1), h = g.hero.pos, near = g.fight.foes.filter((x) => x.awake && Math.hypot(x.pos.x - h.x, x.pos.z - h.z) < 14); return `he ${f(h.x)} ${f(h.y)} ${f(h.z)} ${g.hero.st}, fighting ${g.fight.fighting}, ${window.one.playing?.count ?? ''}; ${near.map((x) => `${x.id}${x.alive ? '' : ' dead'} ${f(x.pos.x)} ${f(x.pos.y)} ${f(x.pos.z)} ${Math.round(x.hp)}`).join(', ')}`; };
  while (Date.now() < end) { await w.wait(500); if (n++ % 6 === 0) { const is = await w.p.evaluate(MEN); if (is !== men) w.say(`      ${(men = is)}`); } /* (his body is drawn where he is: in The Rent it once hung elsewhere) */ const far = await w.p.evaluate(() => { const { him, hero, filmed } = window.one.game, a = him?.group.position, b = hero.pos; return !a || filmed ? 0 : Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }); off = far > 3 ? off + 1 : 0; if (off === 3) lost = `${far.toFixed(1)} m off in ${was}`; t = await w.p.evaluate(() => window.him.told()); if (t.beat !== was) { was = t.beat; w.say(`   ${t.beat}: at ${t.at}, health ${t.hp} %, ${t.foes} enemies, ${t.keys} keys`); } if (t.broke || there()) break; }
  await w.p.evaluate(() => window.him.stop()); w.check('his body is drawn where he is', !lost, lost || 'all the way'); w.check(`by keys from ${from} to ${to}`, there() && !t.broke, `${JSON.stringify(t.took)} tries ${JSON.stringify(t.tries)}${t.broke ? ` ${t.broke}` : ''}`);
}];
export default [
  ['Yun', 150, async (w) => {
    if (!(await w.open(URL))) return; await lets(w); const v = await w.until((q) => q.use === 'Talk to Yun', 60); if (!w.check('Yun waits on the stair', v.use === 'Talk to Yun', w.text(v))) return;
    await w.key('KeyE'); const end = Date.now() + 20_000; let s = await story(w); while (!s.talking && Date.now() < end) { await w.wait(200); s = await story(w); } w.check('she tells him whose stair it is', s.beat === 'one-stair' && s.talking && s.step === 'climb', JSON.stringify(s));
  }],
  plays('the talk', 'climb', 200), plays('climb', 'good-evening', 120), plays('good-evening', 'one-step', 260), plays('one-step', 'old-stair', 90), plays('old-stair', 'to-kang', 150),
  ['shut and opened', 120, async (w) => {
    const was = await story(w); if (!(await w.open(URL))) return; await lets(w); await w.wait(4000); const s = await story(w); w.check('the page is shut, and he is at the same step', s.step === was.step && !!s.step && s.beat === was.beat, `${JSON.stringify(was)} then ${JSON.stringify(s)}`);
    const v = await w.until((q) => /Go on/.test(q.use ?? ''), 12); if (/Go on/.test(v.use ?? '')) await w.key('KeyE'); await w.wait(3000); w.say('  ', w.text(await w.is()), (await w.words(1500)).slice(0, 200));
  }],
  plays('to-kang', 'queue', 260), plays('queue', 'end', 120),
  ['when it is over', 40, async (w) => {
    const s = await story(w); w.check('The Door is done', s.done, JSON.stringify(s)); await w.wait(3000); const v = await w.is(), from = [v.x, v.z]; await w.p.keyboard.down('KeyS'); await w.wait(1200); await w.p.keyboard.up('KeyS'); const n = await w.is(); w.check('and he can walk on', Math.hypot(n.x - from[0], n.z - from[1]) > 1.5, w.text(n));
  }],
];
