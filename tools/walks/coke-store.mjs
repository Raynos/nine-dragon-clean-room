// The slag road's coke store by keys: from the road past the scale and the three heaps to its end and back; the bundle behind the last heap; a pound of coke from him who weighs it to the soup cook by the
// lift; the page opened there again.
import { goes } from './round-hall.mjs';
export const save = 'after-mission-6', as = { level: 11, coins: 600 };
/** the soup counter by the lift */ const SOUP = [-158.6, 91.4, 0];
const Y = 64.05, IN = [[-105, Y, 76], [-104.4, Y, 71], [-104.6, Y, 66.6], [-104.4, Y, 62], [-104, Y, 57], [-104, Y, 52], [-105, Y, 50.6]], back = (way) => [...way].reverse();
/** he presses E for what is offered as `word` */
const takes = async (w, what, word) => { const v = await w.until((q) => q.use?.includes(word), 6); if (!w.check(`${what} is offered`, !!v.use?.includes(word), w.text(v))) return false; await w.wait(300); await w.key('KeyE'); await w.wait(1500); return true; };
export default [
  ['in', 160, async (w) => { if (!(await w.arrives('foundry-homes/stop'))) return; await w.put([-107, Y + .1, 76.4], Math.PI / 2, 4000); if (!(await goes(w, 'from the road past the heaps to the end', IN))) return; await goes(w, 'and back to the road', back(IN)); }],
  ['coke', 160, async (w) => {
    await w.put([-103.9, Y + .1, 61.2], 2.3, 3000); if (!(await takes(w, 'the coke', 'Take the coke'))) return; await goes(w, 'with it along the road', [[-104.4, Y, 66.6], [-104.6, Y, 72], [-108, Y, 76], [-124, Y, 76.4], [-144, Y, 77]]);
    const was = await w.is(); await w.put([SOUP[0], Y + .1, SOUP[1] + .9], Math.PI, 3000); if (!(await takes(w, 'giving it to the cook', 'Give her the coke'))) return; const v = await w.until((q) => q.coins > was.coins || q.xp > was.xp, 6); w.check('she pays for it', v.coins > was.coins || v.xp > was.xp, `${was.coins} to ${v.coins} coins, xp ${was.xp} to ${v.xp}`);
  }],
  ['find', 40, async (w) => { await w.find([-108.4, Y + .05, 50.2], 40 * Math.PI / 180, 'bundle behind the last heap'); }],
  ['again', 90, async (w) => { await w.put([-104.2, Y + .1, 62], 0, 1500); await w.again('at the coke store'); }],
];
