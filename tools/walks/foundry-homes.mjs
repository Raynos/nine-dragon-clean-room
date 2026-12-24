// D11 by keys: from the lift's foot on the slag road into the yard where the Foundry's workers live, past the canteen, down the lane and over the square to the iron gate, and all the way back; then the lane
// behind, whatever he runs into, a shift that changes while he stands in its way, the hidden things, a bowl of soup, and the page opened again there. (Its three rooms: rooms-kit, foundry-homes.)
export const save = 'after-mission-6', as = { level: 12, coins: 300 };
const Y = 64;
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2) }; });
async function goes(w, what, way) {
  for (const [x, z, near = .9] of way) { await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 2.4 || Math.abs(q.y - Y) > .8) { w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const IN = [[-171.4, 95.4], /* (west round the pillar and the crates) */ [-171.4, 98.6, .6], [-170.6, 101.4, .6], [-165.6, 104.6], [-164, 116], [-164, 126], [-164.8, 139.6]], LANE = [[-169.8, 146.6, .7], [-170, 156, .8], [-160, 156.7], [-150, 157], [-143, 156.9], [-137.6, 158.6], [-131.2, 161.2], [-129.2, 164.4, .7]], BACK = [[-131, 169.6], [-143, 170.3], [-155, 170.2], [-164.6, 169.6], [-166.2, 162.4], [-168.6, 157, .8]];
/** what he has before him when he runs that way as long as it takes: he must stand on the ground at the end, alive */
const RUNS = [['the canteen', -173, 143.4, -90], ['the row at the kitchen', -166, 124.6, -90], ['the tubs', -166, 110.8, -90], ['the pit', -164.6, 140.6, -90], ['the wall by the gate', -130, 160, 90], ['the lane\'s west end', -176, 157, -90], ['the back lane\'s west end', -174, 169.4, -90], ['the gate', -131, 165, 90]];
export default [
  ['there', 200, async (w) => { if (!(await w.arrives('foundry-homes/stop'))) return; await w.put([-171.4, Y, 95.4], 1.57, 1500); if (await goes(w, 'from the lift\'s foot along the canteen\'s tables', IN)) await goes(w, 'down the lane and over the square to the gate', LANE); }],
  ['back', 200, async (w) => { await w.put([-129.2, Y, 164.4], w.SOUTH, 1000); if (await goes(w, 'by the lane behind to the first one', BACK)) await goes(w, 'through the yard and up to the slag road', [[-170, 147], ...[...IN].reverse()]); }],
  ['runs', 200, async (w) => {
    for (const [what, x, z, turn] of RUNS) { await w.put([x, Y, z], turn * Math.PI / 180, 700); await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(2600); await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(400); const v = await w.is(); w.check(`he runs at ${what} and stands on the ground`, Math.abs(v.y - Y) < 1.6 && v.hp > 0, w.text(v)); }
    // (and he gets away from there again)
    for (const [x, z, tx, tz] of [[-172.6, 130.3, -165, 128.1], [-170.6, 134.4, -165, 138.6], [-176, 145, -170, 147]]) { await w.put([x, Y, z], 0, 700); await w.e.walk(tx, tz, 1, 12, { flat: true }); const q = await here(w); w.check(`from ${x}, ${z} he comes out between the tables`, Math.hypot(q.x - tx, q.z - tz) < 1.6, JSON.stringify(q)); }
  }],
  ['shift', 240, async (w) => {
    // (he stands still in the middle of their way until it has changed)
    await w.put([-150, Y, 156.9], Math.PI / 2, 1000); await w.wait(75_000); const v = await w.is(); w.check('the shift has gone round him', Math.abs(v.y - Y) < .8 && Math.hypot(v.x + 150, v.z - 156.9) < 1.5 && v.hp > 0, w.text(v)); await goes(w, 'and he goes on', [[-160, 156.7], [-169.6, 156.6, .8]]);
  }],
  ['finds', 120, async (w) => { for (const [what, x, z, turn] of [['bundle behind the lines', -180.6, 143.4, -90], ['satchel by the gate', -129.4, 171.4, 45], ['thing in the back lane', -181.2, 169.2, -90]]) await w.find([x, Y, z], turn * Math.PI / 180, what); }],
  ['tea', 60, (w) => w.counter([-174.5, Y, 139.2], -Math.PI / 2, 'canteen\'s counter')],
  ['again', 90, async (w) => { await w.put([-164.2, Y, 118], w.SOUTH, 1500); await w.again('in the yard'); }],
];
export const sets = [
  ['src/districts/foundry-homes/card.ts', 'STANDS = false', 'STANDS = true'],
  ['src/districts/slag-road/card.ts', "wide: 4, high: 3.6, to: 'foundry' }],", "wide: 4, high: 3.6, to: 'foundry' }, { at: { x: -166, y: Y, z: 103.8 }, facing: 0, wide: 8, high: 3.6, over: 6, to: 'foundry-homes' }],"],
];
