import { mission } from '../zone/mission-kit.mjs';
// Mission 20, Both Hands, third part, three times over: from the last clash through his choice, the lever, the city's answer, the evening by the red door and the count on the ridge, to the
// free city. Once for each of the three ways. In every one he lets go of the lever once; in the third the page is opened again on the evening.
const HANDS = 'tests/one/m20-keys.ts', END = [-188, 400.11, -196.4], HIS = [179.95, -171.35], WAYS = ['cut', 'turn', 'hand'];
const M = mission({ id: 'm20', hands: HANDS });
/** Each way from a save of its own at the last clash. (It goes by itself after 11 s, and a page here needs longer than that to open: he may stand before the choice already) */
const begins = async (w) => { if (!(await w.open(`${M.page}&from=m20.zhen.clash&stand=${END.join(',')}`))) return false; const s = await M.story(w); return w.check('he is at the last clash, or before the choice', s.step === 'zhen' && ['clash', 'choice'].includes(s.beat), JSON.stringify(s)); };
export const save = 'night-market', url = M.page, brings = [HANDS];
const by = async (w, beat, to, secs) => { const [, , plays] = M.plays(beat, to, secs); await plays(w); };
export default WAYS.flatMap((way) => M.parts([[way, 420, async (w) => {
  if (!(await begins(w))) return; await w.p.evaluate((x) => { sessionStorage.setItem('m20 way', x); }, way);
  if (way === 'hand') { await by(w, 'clash', 'evening', 200); const [, , again] = M.again(); await again(w); await by(w, 'evening', 'end', 220); } else await by(w, 'clash', 'end', 380);
  const s = await w.p.evaluate(() => { const o = window.one, q = o.visit.quests; return { chose: q.save.chose['m20.zhen'], done: q.done('m20'), step: q.step('m20')?.id ?? null, playing: !!o.playing && o.playing.hands === 'none' }; });
  w.check('the choice is kept as he made it, and the mission is over', s.chose === way && s.done, JSON.stringify(s)); await w.wait(3000);
  const at = await w.is(); w.check('he stands on the ridge, in the free city', Math.hypot(at.x - HIS[0], at.z - HIS[1]) < 6, w.text(at)); const [, , ends] = M.ends(); await ends(w);
}]]));
