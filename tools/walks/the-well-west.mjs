// The Long Line, The Well's western deck, for somebody of level 5: the water carrier and his two past the bend, and the two who walk under the wire (first, or they would stop
// him on his way); then on foot out of the toll yard and round the bend, into the bend's outer corner, where only the
// district's own floor holds him, with leaps at the railing there; the view, the thieves at the far end, the basket that never arrived; and closed and opened again.
export const save = 'after-mission-6', as = { level: 5, coins: 300 };
const Y = 211.05, /** where the deck bends, and which way it goes on */ BEND = [-95, -0.7], ON = [-0.9085, -0.418], WESTWARD = -2;
const past = (m) => [BEND[0] + ON[0] * m, BEND[1] + ON[1] * m], mark = (w, name) => w.p.evaluate((id) => { const { at, facing } = window.one.game.marks[`the-well-west/${id}`]; return { at: [at.x, at.y, at.z], facing }; }, name);

export default [
  ['arrive', 150, (w) => w.arrives('the-well/stop')],
  ['first', 90, (w) => w.gang('the-well-west.first', [past(8)[0], Y, past(8)[1]], WESTWARD, { men: 3, pays: false })],
  ['round', 90, (w) => w.gang('the-well-west.round', [-59.4, Y, -0.7], w.WEST, { men: 2, pays: false })],
  ['on-foot', 90, async (w) => {
    await w.put([-42.5, Y, -0.7], w.WEST); let low = Infinity;
    for (const [what, to] of [['out of the yard', [-60, -0.7]], ['at the bend', [-94, -0.9]], ['round it', past(26)]]) { const r = await w.e.walk(...to, 1, 25); const v = await w.is(); low = Math.min(low, v.y); w.check(`he walks ${what}`, r.d < 1.6 && v.y > Y - 0.3, w.text(v)); } await w.e.free();
  }],
  ['corner', 40, async (w) => {
    await w.put([-93, Y, -0.7], w.WEST); await w.e.walk(-95.7, 2.3, 0.35, 10); await w.e.free(); await w.wait(600); const v = await w.is(); w.check('he stands in the outer corner', Math.hypot(v.x + 95.7, v.z - 2.3) < 0.8 && Math.abs(v.y - Y) < 0.25, w.text(v));
    await w.leaps('the railing in the corner', [-95.2, Y, 0.3], -0.21, Y - 0.6); await w.leaps('the railing on the right', [-75, Y, -1.5], w.NORTH, Y - 0.6);
  }],
  ['view', 25, async (w) => { const m = await mark(w, 'view'); await w.counter(m.at, m.facing, 'glass at the bend'); }],
  ['gang', 130, (w) => w.gang('the-well-west.line', [past(40)[0], Y, past(40)[1]], WESTWARD, { men: 3, pays: false })],
  ['find', 25, async (w) => { const m = await mark(w, 'find'); await w.find(m.at, m.facing, 'late dinner'); }],
  ['again', 90, (w) => w.again('at the far end')],
];
