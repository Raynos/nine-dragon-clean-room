import { mission } from '../zone/mission-kit.mjs';
// Mission 20, Both Hands, in the city by real keys, first part: the last street and its click; the stair with the two seniors and the nine; the tower's top, the last lamp, the paper and the
// film. The seniors' fight is lost once, and the page is opened again on the stair. The duel is in both-hands-duel.mjs, the leaps are in both-hands-edges.mjs. It is shut in the game.
const HANDS = 'tests/one/m20-keys.ts', START = [-186.4, 400.11, -170.4], END = [-188, 400.11, -196.4];
const M = mission({ id: 'm20', hands: HANDS, begins: {
  'screen to stairs-one': ['street', 'screen', START], 'stairs-one to seniors': ['tower', 'stairs-one', END], 'beaten by the seniors': ['tower', 'seniors', END], 'seniors to students': ['tower', 'seniors', END], 'on the stair again': ['tower', 'students', END], 'students to roof-talk': ['tower', 'students', END],
  'roof-talk to paper': ['lamp', 'roof-talk', END], 'paper to gap': ['paper', 'paper', END],
} });
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  M.plays('screen', 'stairs-one', 240), M.plays('stairs-one', 'seniors', 160), M.beaten('beaten by the seniors', 150), M.plays('seniors', 'students', 300), M.again('on the stair again', 150), M.plays('students', 'roof-talk', 160),
  M.plays('roof-talk', 'paper', 240), M.plays('paper', 'gap', 240),
]);
