import { mission } from '../zone/mission-kit.mjs';
// Mission 20, Both Hands, second part: fight five on the tower's top, stage by stage to her last tenth. It is lost once, and the page is opened again in the middle. What comes after it is not
// decided: the quest stays at that step, and he stands on the street again.
const HANDS = 'tests/one/m20-keys.ts', START = [-186.4, 400.11, -170.4], END = [-188, 400.11, -196.4];
const M = mission({ id: 'm20', hands: HANDS, begins: { 'beaten by her': ['duel', 'gap', END], 'gap to runs': ['duel', 'gap', END], 'in the duel again': ['duel', 'runs', END], 'runs to end': ['duel', 'runs', END] } });
export const save = 'night-market', url = M.page, brings = [HANDS];
const stops = ['it stops before the choice', 60, async (w) => { await w.wait(6000); const s = await M.story(w), is = await w.is(); w.check('the quest is at the choice and not over', s.step === 'zhen' && !s.done, JSON.stringify(s)); w.check('he is on the street again, and his hands are his', !s.black && !s.plays && Math.hypot(is.x - START[0], is.z - START[2]) < 4, w.text(is)); const { hp } = await M.body(w); w.check('and he is whole', hp > 1000, `${hp}`); }];
export default M.parts([M.beaten('beaten by her', 150), M.plays('gap', 'runs', 400), M.again('in the duel again', 150), M.plays('runs', 'end', 500), stops]);
