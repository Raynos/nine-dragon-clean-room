import { mission } from '../zone/mission-kit.mjs';
// Mission 10, The Gate, in the city by real keys: up the Foundry's street past the torch men; Master Lo's room, out of it by its door once and in again, and her fight, lost once;
// the hall before the flood wall, Zhen, the pump, her cheek; and backwards under the leaf. The page is opened again in her room and before Zhen.
const HANDS = 'tests/one/m10-hands.ts', STREET = [-67, 65.1, 121], /* (the gate he comes in by from the river's bank: there he meets only one of the two) */ BANK = [-48.6, 65.15, 107.2], DOOR = [-65, 65.1, 83], YARD = [-65, 65.1, 99], ROOM = [-52.8, 82.2];
const M = mission({ id: 'm10', hands: HANDS, begins: {
  'floor to bench': ['find', null, STREET], 'over the bank': ['find', null, BANK], 'out and in': ['bench', 'bench', DOOR], 'bench to lo': ['bench', 'bench', DOOR], 'beaten by Lo': ['lo', 'lo', DOOR], 'lo to yard': ['lo', 'lo', DOOR],
  'yard to wall': ['yard', 'yard', YARD], 'before Zhen again': ['wall', 'wall', YARD], 'wall to pump': ['wall', 'wall', YARD], 'pump to cheek': ['pump', 'pump', YARD], 'beaten by Zhen': ['cheek', 'cheek', YARD], 'cheek to under': ['cheek', 'cheek', YARD], 'under to end': ['under', 'under', YARD],
} }), { story, plays } = M;
const use = async (w, word, secs) => { const v = await w.until((q) => word.test(q.use ?? ''), secs); if (!w.check(`${word.source} is offered`, word.test(v.use ?? ''), w.text(v))) return false; await w.key('KeyE'); return true; };
const inRoom = (q) => Math.hypot(q.x - ROOM[0], q.z - ROOM[1]) < 8 && q.y > 90;
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  M.opens(),
  plays('floor', 'bench', 240),
  ['over the bank', 280, plays('floor', 'bench', 240)[2]],
  ['out and in', 170, async (w) => {
    let v = await w.until(inRoom, 40); if (!w.check('he stands in her room', inRoom(v), w.text(v))) return; await w.wait(1500);
    await M.goes(w, ROOM[0], ROOM[1] + 5.9); if (!(await use(w, /Back out to the Foundry/, 10))) return; v = await w.until((q) => q.y < 70, 30); const s = await story(w); w.check('and is out in the hall again, at the same step', v.y < 70 && v.y > 63 && s.step === 'bench', `${JSON.stringify(s)} ${w.text(v)}`);
    await w.wait(2000); if (!(await use(w, /Go in to Master Lo/, 20))) return; v = await w.until(inRoom, 40); w.check('and goes in again', inRoom(v), w.text(v));
  }],
  plays('bench', 'lo', 120),
  M.beaten('beaten by Lo', 150),
  plays('lo', 'yard', 420),
  plays('yard', 'wall', 150),
  M.again('before Zhen again', 150),
  plays('wall', 'pump', 300),
  plays('pump', 'cheek', 300),
  M.beaten('beaten by Zhen', 150),
  plays('cheek', 'under', 300),
  plays('under', 'end', 120),
  M.ends(),
]);
