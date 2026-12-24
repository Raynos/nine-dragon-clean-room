import { mission } from '../zone/mission-kit.mjs';
// Mission 20, Both Hands, in the city by real keys, as far as it is made: the last street and its click; the stair with the two seniors and the nine; the tower's top, the last lamp, the
// paper; and fight five to her last tenth. Both fights are lost once, the page is opened again on the stair and in the duel, and at the end he leaps off the stair and the roof. What comes
// after the duel is not decided, and the quest stays there. It is shut in the game.
const HANDS = 'tests/one/m20-keys.ts', START = [-186.2, 400.11, -162], END = [-188, 400.11, -196.4], R = Math.PI;
const M = mission({ id: 'm20', hands: HANDS, begins: {
  'screen to stairs-one': ['street', 'screen', START], 'stairs-one to seniors': ['tower', 'stairs-one', END], 'beaten by the seniors': ['tower', 'seniors', END], 'seniors to students': ['tower', 'seniors', END], 'on the stair again': ['tower', 'students', END], 'students to roof-talk': ['tower', 'students', END],
  'roof-talk to paper': ['lamp', 'roof-talk', END], 'paper to gap': ['paper', 'paper', END], 'beaten by her': ['duel', 'gap', END], 'gap to runs': ['duel', 'gap', END], 'in the duel again': ['duel', 'runs', END], 'runs to end': ['duel', 'runs', END], stairs: ['tower', 'stairs-two', END], top: ['lamp', 'last-lamp', END],
} });
export const save = 'night-market', url = M.page, brings = [HANDS];
const stops = ['it stops before the choice', 60, async (w) => { await w.wait(6000); const s = await M.story(w), is = await w.is(); w.check('the quest is at the choice and not over', s.step === 'zhen' && !s.done, JSON.stringify(s)); w.check('he is on the street again, and his hands are his', !s.black && !s.plays && Math.hypot(is.x - START[0], is.z - START[2]) < 4, w.text(is)); }];
const looks = (w) => w.p.evaluate(() => { const { hero, fight } = window.one.game, { x, y, z } = hero.pos; return { x, y, z, st: hero.st, ground: hero.grounded, dead: hero.dead || fight.fighter.down, beat: window.one.visit.file.mine.live.get('beat')?.at.m20 }; });
const edges = ['the edges', 300, async (w) => {
  for (const [at, tries] of [['stairs', [[4, 5.5, -20, R / 2], [1.8, 2.75, -7.3, R / 2], [1.8, 8.2, -33.9, R / 2]]], ['top', [[0, 0.05, -6, R], [0, 0.05, 6, 0], [-9.5, 0.05, 0, -R / 2], [6, 0.05, -7, R * 0.75]]]]) {
    if (!(await M.from(w, at))) return;
    for (const [x, y, z, turn] of tries) {
      const s = await w.p.evaluate(async ([m, q]) => (await import(m)).spot(...q), [w.brings[HANDS], [at, x, y, z, turn]]); await w.p.evaluate(({ at: p, yaw }) => { window.one.game.put({ at: p, facing: yaw + Math.PI }); window.one.game.cam.yaw = yaw; }, s); await w.wait(600); const a = await looks(w);
      await w.p.keyboard.down('ShiftLeft'); await w.p.keyboard.down('KeyW'); await w.wait(180); await w.p.keyboard.press('Space', { delay: 60 }); await w.wait(900); await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); let q = a, low = a.y, died = false; for (const t = Date.now(); Date.now() - t < 9000 || (!q.ground && Date.now() - t < 20_000);) { await w.wait(100); q = await looks(w); low = Math.min(low, q.y); died ||= q.dead; }
      w.check(`${at} at ${x}, ${z}: he leaps over the edge, does not die, and stands on it again`, !died && q.ground && q.beat === a.beat && Math.abs(q.y - a.y) < 6, `from ${a.y.toFixed(1)}, lowest ${low.toFixed(1)}, now ${[q.x, q.y, q.z].map((v) => v.toFixed(1))}, ${q.st}, ${q.beat}`);
    }
  }
}];
export default M.parts([
  M.plays('screen', 'stairs-one', 240), M.plays('stairs-one', 'seniors', 160), M.beaten('beaten by the seniors', 150), M.plays('seniors', 'students', 300), M.again('on the stair again', 150), M.plays('students', 'roof-talk', 160),
  M.plays('roof-talk', 'paper', 240), M.plays('paper', 'gap', 240), M.beaten('beaten by her', 150), M.plays('gap', 'runs', 400), M.again('in the duel again', 150), M.plays('runs', 'end', 500), stops, edges,
]);
