// The Dyers' Hall under the Night Market by keys: down its hanging stair, once round the hall between the vats and the lines, and up again; both gangs; the cloth to the blue vat; up the scaffold to the catwalk; tea, the trader and the finds.
export const save = 'after-mission-6', as = { level: 6, coins: 200 };
const UPPER = 226, Y = 211;
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; }), say = (q) => [q.x, q.y, q.z].map((v) => v.toFixed(1)).join(', ');
async function goes(w, what, way) {
  for (const [x, y, z] of way) { await w.e.walk(x, z, .7, 20, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 1.6 || Math.abs(q.y - y) > 1.2) return w.check(what, false, `on the way to ${x}, ${y}, ${z}: ${say(q)}`); }
  return w.check(what, true, say(await here(w)));
}
const spot = (w, name) => w.p.evaluate((id) => { const m = window.one.game.marks[`dyers-hall/${id}`]; return [[m.at.x, m.at.y, m.at.z], m.facing]; }, name);
const STAIR = [[34.3, UPPER, 98.7], [34.3, Y, 126.6], [30, Y, 127.1]];
export default [
  // (the gangs first: on his round he runs through the one at the lines, and then it is no longer three)
  ['lines', 160, async (w) => { if (await w.arrives('night-market/stop')) await w.gang('dyers-hall.lines', [-22.6, Y + .1, 123.4], 0, { men: 3 }); }],
  ['cut', 130, (w) => w.gang('dyers-hall.cut', [13, Y + .1, 131.6], Math.PI / 4, { men: 3 })],
  ['round', 360, async (w) => {
    await w.put([28, UPPER + .1, 98.7], w.EAST, 4000);
    if (!(await goes(w, 'through the gap and down the hanging stair into the hall', STAIR))) return;
    if (!(await goes(w, 'once round it: the vats, the lines, the shops, the tables', [[13, Y, 126.4], [-10.4, Y, 126], [-20.8, Y, 123], [-20.8, Y, 97.4], [4, Y, 97.6], [28, Y, 99], [28, Y, 127.1]]))) return;
    if (!(await goes(w, 'into its south on both sides of the opening, and back', [[13, Y, 126.4], [11, Y, 131.6], [21, Y, 139.6], [11, Y, 131.6], [13, Y, 126.4], [-10.4, Y, 126], [-23.4, Y, 125.6], [-23.4, Y, 140], [-23.4, Y, 125.6], [-10.4, Y, 126], [13, Y, 126.4], [28, Y, 127.1]]))) return;
    await goes(w, 'and up again on to the great floor', [[34.3, Y, 126.6], [34.3, UPPER, 98.7], [28, UPPER, 98.7]]);
  }],
  ['tea', 45, async (w) => { if (!(await w.arrives('dyers-hall/stop'))) return; const [p, f] = await spot(w, 'tea'); await w.counter(p, f, 'tea counter'); }],
  ['trader', 25, async (w) => { const [p, f] = await spot(w, 'trader'); await w.counter(p, f, 'trader'); }],
  // (the fourth lies far from both gangs; the suitcase lies among the colour cutters, and nothing is opened with them after him)
  ['finds', 200, async (w) => {
    const look = async (id, what) => { const [p, f] = await spot(w, id); await w.find(p, f, what); };
    await look('find 1', 'satchel on the catwalk'); await look('find 2', 'bundle behind the last line'); await look('find 4', 'find by the northern wall');
    await w.gang('dyers-hall.cut', [13, Y + .1, 131.6], Math.PI / 4, { men: 3 }); await look('find 3', 'suitcase in the south corner');
  }],
  ['climb', 90, async (w) => {
    await w.put([11, Y + 1.2, 101.6], w.WEST, 2500);
    for (const [x, z, up] of [[8.6, 101.6, 2.4], [5.6, 101.4, 4.8], [2.2, 101.4, 7.2], [-.6, 101.4, 9.35]]) {
      await w.p.evaluate(([tx, tz]) => { const g = window.one.game, p = g.hero.pos; g.cam.yaw = Math.atan2(tx - p.x, tz - p.z) + Math.PI; }, [x, z]); await w.wait(120);
      /* (forward until he is over the deck and no longer: at a full run he flies over it. One long press: a second one in the air opens the umbrella) */ await w.p.keyboard.down('KeyW'); await w.wait(60); await w.p.keyboard.down('Space'); for (const end = Date.now() + 1500; Date.now() < end;) { await w.wait(16); const p = await here(w); if (Math.hypot(p.x - x, p.z - z) < .8) break; } await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('Space'); await w.wait(1100);
      const q = await here(w); /* (or already by his hands on the next) */ if (!w.check(`on the deck ${up} m up, or higher`, q.y - Y > up - .3, say(q))) return;
    }
  }],
];
