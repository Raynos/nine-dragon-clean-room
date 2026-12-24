// W8 by keys: from Temple Street's travel stop through its south gate and down the lane of the brass yard to the lift, 46 m down, along the slag road and up the steps into the Foundry's first street, and all
// the way back; then leaps at the yard's rims, the gang there, and the page opened again up in the yard.
export const save = 'after-mission-6', as = { level: 12, coins: 300 }, opens = ['temple-yard', 'slag-road'];
const Y = 110, LOW = 64, HEAD = [-174.8, 95.4];
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
async function goes(w, what, way, y, slack = .7) {
  for (const [x, z, near = 1] of way) { await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 3 || Math.abs(q.y - y) > slack) { w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const rides = async (w, up) => { const from = Date.now(); let v = await w.until((q) => (up ? q.y > Y - .3 : q.y < LOW + .5), 75); await w.wait(1400); v = await w.is(); w.check(up ? 'it takes him up to the yard' : 'it takes him down to the slag road', Math.abs(v.y - (up ? Y : LOW)) < .4, `${w.text(v)}, ${((Date.now() - from) / 1000).toFixed(0)} s by the wall clock`); };
const LANE = [[-150.7, 45], [-151.2, 49], [-154.4, 53.6], [-157.2, 58.6], [-159.8, 63], [-162, 66.4], [-168.4, 70.4], [-172, 75], [-175.6, 81], [-178.2, 86], [-176, 88.6], [-174.8, 90, .5], [HEAD[0], 92.4, .4]], ROAD = [[-171.4, 95.4, .6], [-166.6, 95.3], [-154, 95.2], [-149.4, 93.4], [-147.8, 90], [-147.8, 80], [-146, 76.9], [-128, 76.9], [-114, 76.4], [-101.6, 76.3], [-98.8, 75.8, .6]];
const STEPS = [[-96, 75.6, .6], [-95, 80, .8], [-94.9, 84.6, .8], [-93, 86.9, .6], [-87.4, 86.9, .8], [-84.4, 89.8, .8], [-83.2, 96], [-81.5, 98.7, .6], [-78.6, 97.7, .6], [-75.4, 96.7, .6], [-72.7, 95.8, .6], [-69.4, 95.2]];
export default [
  ['there', 300, async (w) => {
    if (!(await w.arrives('temple-street/stop'))) return;
    if (!(await goes(w, 'from the travel stop through the hollow and down the lane to the lift\'s landing', [[-135.6, 23], [-141, 32], [-147.4, 41.4], ...LANE], Y))) return;
    await w.wait(9000); if (!(await goes(w, 'into the lift', [[...HEAD, .4]], Y))) return; await rides(w, false);
    if (!(await goes(w, 'out and along the slag road', ROAD, LOW))) return; await goes(w, 'up the steps and through the workshop into the Foundry\'s street', STEPS, LOW + 1, 1.3);
  }],
  ['back', 260, async (w) => {
    if (!(await goes(w, 'through the workshop and down the steps again', [...[...STEPS].reverse().slice(1), [-98.8, 75.8, .6], [-101.6, 76.3]], LOW + 1, 1.3))) return; if (!(await goes(w, 'along the slag road to the lift', [...ROAD].reverse().slice(2), LOW))) return;
    await w.wait(16_000); if (!(await goes(w, 'it has come for him, and he steps in', [[...HEAD, .4]], LOW))) return; await rides(w, true); await goes(w, 'up the lane and through the gate into Temple Street', [...[...LANE].reverse(), [-147.4, 41.4], [-141, 32]], Y);
  }],
  ['rims', 260, async (w) => {
    // (nothing unseen holds him in the free city: a railing holds whoever walks, and whoever leaps over it comes down under his umbrella)
    for (const [what, x, z, tx, tz] of [['the rail by the gate', -149.6, 47.6, -145, 45.8], ['the north rim', -147.6, 53.4, -144, 48.4], ['the nose', -140, 60, -132, 56.6], ['the east rim', -146.6, 67.4, -140, 62.6], ['the east rim by the stalls', -155.4, 79.4, -150, 75.6], ['the south rim', -167, 92.4, -168.6, 100], ['the corner by the lift', -176.4, 88.2, -178.2, 95], ['the lane\'s end', -181.6, 91.6, -176, 95], ['the landing', -174.8, 91.6, -168, 95]]) {
      const turn = Math.atan2(tx - x, tz - z); await w.put([x, Y, z], turn, 600); await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(2600); await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(400);
      const v = await w.is(); w.check(`${what} holds whoever runs at it`, /* (or he has run into the lift, and it goes) */ (v.y > Y - .6 || Math.hypot(v.x - HEAD[0], v.z - HEAD[1]) < 2.1) && v.hp > 0, w.text(v)); await w.leaps(`${what}`, [x, Y, z], turn, LOW - 3);
    }
  }],
  ['fight', 160, (w) => w.gang('temple-yard.handles', [-161, Y, 71.6], 0.6, { men: 3 })],
  ['work', 160, async (w) => { for (const [what, x, z, turn] of [['bag by the gate', -149.6, 52.2, 1], ['case at the lane\'s end', -183.2, 92.4, 0], ['bundle by the shed', -142.9, 60.6, -1.57]]) await w.find([x, Y, z], turn, what); await w.find([-151.6, LOW, 81], Math.PI, 'bag at the corner below'); await w.find([-171.4, LOW, 102.8], -1.57, 'case by the lift below'); }],
  ['again', 90, async (w) => { await w.put([-172, Y, 87], w.SOUTH, 1500); await w.again('in the yard'); }],
];
