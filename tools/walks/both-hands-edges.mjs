import { mission } from '../zone/mission-kit.mjs';
// The heights of Both Hands (mission 20) by real keys, during its beats: over the low walls of the stair, out of its two windows, and off the tower's top. He may leap, but not die of it, and
// he stands on it again.
const HANDS = 'tests/one/m20-keys.ts', END = [-188, 400.11, -196.4], R = Math.PI;
const M = mission({ id: 'm20', hands: HANDS, begins: { stairs: ['tower', 'stairs-two', END], top: ['lamp', 'last-lamp', END] } });
export const save = 'night-market', url = M.page, brings = [HANDS];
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
export default M.parts([edges]);
