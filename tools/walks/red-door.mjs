// Red Door after mission 6, the theatre down: he comes by the travel stop, goes over the heap and down again, along the rail and through the passage into the
// kitchens' lane, beats the patrol, the thieves and the gang on the stair tower, whose contract is paid. On the heap's top the page is closed and opened again.
export const save = 'after-mission-6', as = { level: 7, coins: 200 };

/** the terrace's own frame: s along the theatre's wall to the south, q out from it to the rail; and the lane's, s along it */
const Y = 192.05, W = (s, q, y = Y) => [160.05 + 0.6795 * s - 0.7337 * q, y, 35.56 + 0.7337 * s + 0.6795 * q], L = (s, q) => [168.66 - 0.5123 * s + 0.8588 * q, Y, 20.71 - 0.8588 * s - 0.5123 * q];
const OUT = Math.atan2(-0.7337, 0.6795), IN = OUT + Math.PI, NORTH = Math.atan2(-0.6795, -0.7337), DEEP = Math.atan2(-0.5123, -0.8588);
/** he goes there by the keys, and must have come */
const goes = async (w, what, [x, , z], near = 0.9, secs = 12) => { const r = await w.e.walk(x, z, near, secs, { flat: true }); return w.check(what, r.d < near + 0.5, `${r.d.toFixed(1)} m off, y ${r.y?.toFixed(1)}, ${r.took.toFixed(1)} s`); };

export default [
  ['arrive', 150, (w) => w.arrives('red-door/stop')],
  ['heap', 90, async (w) => {
    await goes(w, 'along the rail', W(27, 9.2)); await goes(w, 'to its foot', W(24.5, 9.2)); await goes(w, 'up the heap', W(24.5, -4), 1, 16); await goes(w, 'on to its top', W(14, -9.3), 1, 12);
    const v = await w.is(); w.check('he stands on its top', v.y > 199, w.text(v));
  }],
  ['top', 90, async (w) => { await w.put(W(14, -9.51, 202.1), OUT, 1200); await w.again('on the heap'); }],
  ['down', 60, async (w) => { await w.put(W(14, -9.51, 202.1), OUT, 800); await goes(w, 'over the gorge side', W(24.5, -4), 1, 12); await goes(w, 'down again', W(24.5, 9.2), 1, 14); const v = await w.is(); w.check('he is on the terrace', Math.abs(v.y - 192) < 1, w.text(v)); }],
  ['rail', 90, async (w) => {
    await w.put(W(27, 9.2), OUT); for (const [what, s, q] of [['past the heap, 1', 25, 9.2], ['past the heap, 2', 19, 9.3], ['past the heap, 3', 11, 7.1], ['past the heap, 4', 3, 5.4], ['to the north end', -6.2, 4.29], ['into the passage', -6.4, -3], ['through it', -4, -13], ['to the lane', -3.6, -17.5]]) if (!(await goes(w, what, W(s, q)))) break;
  }],
  ['patrol', 110, (w) => w.gang('red-door.patrol', L(-2, 1.7), DEEP, { men: 3, pays: false })],
  ['thieves', 110, (w) => w.gang('red-door.lane', L(16.5, 1.7), DEEP, { men: 3, pays: false })],
  ['tower', 130, (w) => w.gang('red-door.tower', W(-21, 3), NORTH, { men: 4 })],
  // (no Escape here: while he looks out it opens the menu, and the page stands)
  ['view', 40, async (w) => { await w.put(W(24.1, 10.9), OUT, 1000); const v = await w.until((q) => /Look out/.test(q.use ?? ''), 5); if (!w.check('he can look out', /Look out/.test(v.use ?? ''), w.text(v))) return; await w.key('KeyE'); await w.wait(1500); const back = await w.until((q) => /Look out/.test(q.use ?? ''), 20); w.check('and has his hands again', /Look out/.test(back.use ?? ''), w.text(back)); }],
  ['finds', 60, async (w) => { await w.find(W(-27.4, 9.7), OUT, 'chest on the tower'); await w.find(L(28.2, 1.6), DEEP, 'bag in the lane'); await w.find(W(39.6, 6), IN, 'suitcase by the south steps'); }],
  ['street', 90, async (w) => { await w.put(W(-6.6, 4.1), NORTH, 1000); await w.again('at the north end'); }],
];
