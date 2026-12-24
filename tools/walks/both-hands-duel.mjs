import { mission } from '../zone/mission-kit.mjs';
// Mission 20, Both Hands, second part: fight five on the tower's top, stage by stage to her last tenth. It is lost once, and the page is opened again in the middle. What comes after it is in
// both-hands-end.mjs.
const HANDS = 'tests/one/m20-keys.ts', START = [-186.4, 400.11, -170.4], END = [-188, 400.11, -196.4];
const M = mission({ id: 'm20', hands: HANDS, begins: { 'beaten by her': ['duel', 'gap', END], 'gap to runs': ['duel', 'gap', END], 'in the duel again': ['duel', 'runs', END], 'runs to clash': ['duel', 'runs', END], 'through the gap in the boards': ['street', 'screen', START] } });
export const save = 'night-market', url = M.page, brings = [HANDS];
/** the board wall across the street's south end has a gap for whoever has finished mission 19 (src/districts/last-stair) */
const boards = ['through the gap in the boards', 60, async (w) => {
  for (const [says, z, facing, there] of [['in', -162, Math.PI, (q) => q.z < -168], ['out', -170.4, 0, (q) => q.z > -164]]) {
    await w.p.evaluate(({ at, facing: f }) => { window.one.game.put({ at, facing: f }); }, { at: { x: -186.5, y: 400.11, z }, facing }); await w.wait(1500);
    await w.p.keyboard.down('KeyW'); await w.wait(2500); await w.p.keyboard.up('KeyW'); const q = await w.is(); w.check(`he goes ${says} by it`, there(q), w.text(q));
  }
}];
export default M.parts([M.beaten('beaten by her', 150), M.plays('gap', 'runs', 400), M.again('in the duel again', 150), M.plays('runs', 'clash', 500), boards]);
