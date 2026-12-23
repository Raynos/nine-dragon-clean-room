// The Long Line, The Well's western deck, for somebody of level 5: the two who walk under the wire, then the water carrier and his two past the bend (in this order: whoever is set down
// within 45 m of a gang's place and looks at it doesn't see it come); then on foot out of the toll yard and round the bend, into the bend's outer corner, where only the district's own floor
// holds him, with leaps at the railing there; the view, the thieves at the far end, the basket that never arrived; and closed and opened again.
export const save = 'after-mission-6', as = { level: 5, coins: 300 };
const Y = 211.05, /** where the deck bends, and which way it goes on */ BEND = [-95, -0.7], ON = [-0.9085, -0.418], WESTWARD = -2;
const past = (m) => [BEND[0] + ON[0] * m, BEND[1] + ON[1] * m], mark = (w, name) => w.p.evaluate((id) => { const { at, facing } = window.one.game.marks[`the-well-west/${id}`]; return { at: [at.x, at.y, at.z], facing }; }, name);

export default [
  ['arrive', 150, (w) => w.arrives('the-well/stop')],
  ['round', 90, (w) => w.gang('the-well-west.round', [-59.4, Y, -0.7], w.WEST, { men: 2, pays: false })],
  ['first', 90, (w) => w.gang('the-well-west.first', [past(8)[0], Y, past(8)[1]], WESTWARD, { men: 3 })],
  ['on-foot', 90, async (w) => {
    await w.put([-42.5, Y, -0.7], w.WEST); let low = Infinity;
    for (const [what, to] of [['out of the yard', [-60, -0.7]], ['at the bend', [-94, -0.9]], ['round it', past(26)]]) { const r = await w.e.walk(...to, 1, 25); const v = await w.is(); low = Math.min(low, v.y); w.check(`he walks ${what}`, r.d < 1.6 && v.y > Y - 0.3, w.text(v)); } await w.e.free();
  }],
  ['corner', 40, async (w) => {
    await w.put([-93, Y, -0.7], w.WEST); await w.e.walk(-95.7, 2.3, 0.35, 10); await w.e.free(); await w.wait(600); const v = await w.is(); w.check('he stands in the outer corner', Math.hypot(v.x + 95.7, v.z - 2.3) < 0.8 && Math.abs(v.y - Y) < 0.25, w.text(v));
    await w.leaps('the railing in the corner', [-95.2, Y, 0.3], -0.21, Y - 0.6); await w.leaps('the railing on the right', [-75, Y, -1.5], w.NORTH, Y - 0.6);
  }],
  ['view', 45, async (w) => {
    const m = await mark(w, 'view'), was = (await w.is()).xp; await w.put(m.at, m.facing, 1200); const v = await w.until((q) => q.use === 'Look out', 5); if (!w.check('he can look out at the bend', v.use === 'Look out', w.text(v))) return;
    await w.key('KeyE'); await w.wait(2500); await w.until((q) => q.use === 'Look out', 14); const now = await w.is(); w.check('the view is his, and lets him go again', now.xp > was && now.use === 'Look out', `xp ${was} to ${now.xp}`);
  }],
  ['gang', 130, (w) => w.gang('the-well-west.line', [past(40)[0], Y, past(40)[1]], WESTWARD, { men: 3 })],
  ['find', 25, async (w) => { const m = await mark(w, 'find'); await w.find(m.at, m.facing, 'late dinner'); }],
  ['again', 90, (w) => w.again('at the far end')],
];
