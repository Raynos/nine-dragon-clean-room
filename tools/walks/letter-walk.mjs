// The letter walk under the New Tower, for somebody of level 17: he comes by its stop, goes on foot from the square's bridge through the gap in the railing
// round to Station Road's bridge, eats, beats the quiet men, hands a letter in (his next contract), beats the thieves, opens the case behind the beds and leaps at the railing in every second slice.
export const save = 'after-mission-6', as = { level: 17, coins: 600 };
const RAD = Math.PI / 180, UP = 250.09;
/** as src/districts/tower-walk/plan.ts measures it: in slice n, x along its face and z out from the wall */
const on = (n, x, z) => { const a = (n + .5) * 11.25 * RAD, t = 90 * RAD - a; return [120 + Math.cos(a) * 45 + Math.cos(t) * x + Math.sin(t) * z, UP, 140 + Math.sin(a) * 45 - Math.sin(t) * x + Math.cos(t) * z]; }, out = (n) => 90 * RAD - (n + .5) * 11.25 * RAD;
/** W held, the lens turned to each point in turn */
async function goes(w, points) {
  let v = await w.is(), near = Infinity, stood = 0, longest = 0; await w.p.keyboard.down('KeyW'); const from = Date.now();
  for (const [x, , z] of points) for (near = Infinity; near > 1.4 && Date.now() - from < 60_000;) {
    await w.p.evaluate(([a, b]) => { const g = window.one.game, h = g.hero.pos; g.cam.yaw = Math.atan2(h.x - a, h.z - b); }, [x, z]); await w.wait(100); const n = await w.is(); near = Math.hypot(n.x - x, n.z - z);
    stood = Math.hypot(n.x - v.x, n.z - v.z) < .1 ? stood + .1 : 0; longest = Math.max(longest, stood); v = n;
  }
  await w.p.keyboard.up('KeyW'); w.check('he comes to the other end', near <= 1.4 && Math.abs(v.y - 250) < .4, `${near.toFixed(1)} m from it, ${w.text(v)}`); w.check('nothing stops him on the way', longest < 1, `he stood ${longest.toFixed(1)} s`);
}
const WAY = [[66, UP, 143], [74.9, UP, 141], [75.4, UP, 138], on(16, -.6, 2.4), on(17, 0, 2.9), on(18, 0, 3), on(19, 0, 2.9), on(20, 0, 2.6), on(21, 0, 2.7), on(22, 0, 3)], EAST = [on(26, 0, 3.2), on(27, 0, 3.2), on(28, 0, 3), on(29, 0, 3), on(30, 0, 3), on(30, -3, 3.4), [167.6, UP, 134.6], [172, UP, 136.2]];

export default [
  ['arrive', 150, (w) => w.arrives('letter-walk/stop')],
  ['on foot', 80, async (w) => { await w.put([60, UP, 143.4], w.EAST, 4000); await goes(w, WAY); }],
  ['tea', 25, (w) => w.counter(on(18, .4, .4), out(18) + Math.PI, 'bun shop')],
  ['trader', 25, (w) => w.counter(on(20, .4, .4), out(20) + Math.PI, 'paper shop')],
  ['gang', 130, (w) => w.gang('letter-walk.quiet', on(22, -2.5, 3), out(22) - Math.PI / 2, { men: 3 })],
  ['letter', 60, async (w) => {
    const was = await w.is(); await w.put(on(17, -.1, 3.4), out(17), 1200); let v = await w.until((q) => /letter/i.test(q.use ?? ''), 6); if (!w.check('somebody has a letter for him to take', /letter/i.test(v.use ?? ''), w.text(v))) return; await w.key('KeyE'); await w.wait(900);
    await w.put(on(22, -.35, -1.25), out(22) + Math.PI, 1200); v = await w.until((q) => /hand/i.test(q.use ?? ''), 6); if (!w.check('it can be handed in at the counter', /hand/i.test(v.use ?? ''), w.text(v))) return; await w.key('KeyE'); v = await w.until((q) => q.coins > was.coins || q.xp > was.xp || q.level > was.level, 8); w.check('and he is paid for it', v.coins > was.coins || v.xp > was.xp || v.level > was.level, w.text(v));
  }],
  ['east', 80, async (w) => { await w.put(on(25, -2, 3.2), out(25) - Math.PI / 2, 4000); await goes(w, EAST); }],
  ['thieves', 130, (w) => w.gang('letter-walk.parcels', on(26, -1, 3), out(26) - Math.PI / 2, { men: 3 })],
  ['find', 25, (w) => w.find(on(27, -.85, 1.7), out(27) + Math.PI, 'satchel between the beds')],
  ['leaps', 90, async (w) => {
    for (const n of [17, 19, 21, 23, 25, 27, 29, 30]) await w.leaps(`the railing in slice ${n}`, on(n, 1.2, 3), out(n), 249.5);
    await w.leaps('the end by the gate', on(16, -1.4, 3.4), out(16) + Math.PI / 2, 249.5); await w.leaps('the corner by the east bridge', on(31, 3.7, 3), out(31), 249.5);
  }],
  ['again', 90, async (w) => { await w.put(on(21, 0, 3), out(21), 1500); await w.again('on the terrace'); }],
];
