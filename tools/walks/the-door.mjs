import { mission } from '../zone/mission-kit.mjs';
// Mission 3, The Door, in the city by real keys, from the foot of the last flight but one under Red Door to the knock at the new door. Each part goes on where the one before it ended,
// so the whole of it is one walk; in the middle the page is shut and opened again. tests/one/m3-keys.ts plays. No picture is drawn.
const HANDS = 'tests/one/m3-keys.ts', M = mission({ id: 'm3', hands: HANDS, open: true }), { story, plays } = M;
// (the save knows the Stop already, which nobody can after mission 2: with it Kang fell to these hands while no true player could beat him)
export const save = 'after-mission-2', as = { learned: ['slide'] }, url = M.page, brings = [HANDS];
export default M.parts([
  ['Yun', 150, async (w) => {
    if (!(await w.open(M.page))) return; const v = await w.until((q) => q.use === 'Talk to Yun', 60); if (!w.check('Yun waits on the stair', v.use === 'Talk to Yun', w.text(v))) return;
    await w.key('KeyE'); const end = Date.now() + 20_000; let s = await story(w); while (!s.talking && Date.now() < end) { await w.wait(200); s = await story(w); } w.check('she tells him whose stair it is', s.beat === 'one-stair' && s.talking && s.step === 'climb', JSON.stringify(s));
  }],
  plays('the talk', 'climb', 200), plays('climb', 'good-evening', 120), plays('good-evening', 'one-step', 260), plays('one-step', 'old-stair', 90), plays('old-stair', 'to-kang', 150),
  ['shut and opened', 120, async (w) => {
    const was = await story(w); if (!(await w.open(M.page))) return; await w.wait(4000); const s = await story(w); w.check('the page is shut, and he is at the same step', s.step === was.step && !!s.step && s.beat === was.beat, `${JSON.stringify(was)} then ${JSON.stringify(s)}`);
    const v = await w.until((q) => /Go on/.test(q.use ?? ''), 12); if (/Go on/.test(v.use ?? '')) await w.key('KeyE'); await w.wait(3000); w.say('  ', w.text(await w.is()), (await w.words(1500)).slice(0, 200));
  }],
  plays('to-kang', 'queue', 260), plays('queue', 'end', 120),
  M.ends(),
]);
