// The last street under the tower (Engine Row, 400 m up), by keys: in from the rock through the gap in the board wall, past its twelve doors to the north end and back out; the parcel by the meters, the view
// from the bench, the key that somebody behind one of the doors misses, a run at its rails, and the page opened again there.
export const save = 'after-mission-6', as = { level: 18, coins: 300 };
const Y = 400.08, NORTH = [[-203, -166], [-196, -161.8], [-188.6, -163.6], [-186.5, -164.6], [-186.5, -167.6], [-186.7, -174], [-187.15, -181], [-187.7, -187], [-188.2, -191.7], [-188, -196.2]];
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), names = (w) => w.p.evaluate(() => window.one.mmo.area?.name ?? null);
const go = async (w, what, way) => { for (const [i, [x, z]] of way.entries()) { await w.e.walk(x, z, .5, 12, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.3 || Math.abs(v.y - Y) > 1) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };
/** the six doors at which he may knock, a step before each (zone.ts) */ const DOORS = [[-189.73, -187], [-189.36, -182.5], [-188.58, -173.1], [-186.5, -191.8], [-185.3, -176.7], [-185.1, -173.1]];
export default [
  ['in', 150, async (w) => { if (!(await w.arrives('last-stair/shelf'))) return; await w.wait(2500); await go(w, 'over the rock, through the gap and up the whole street', NORTH); w.say('   the map says', await names(w)); await w.shot?.('north'); }],
  ['parcel', 40, async (w) => { await w.find([-189, Y, -196.4], w.WEST, 'parcel by the meters'); }],
  ['out', 120, async (w) => { await w.put([-188, Y, -196.2], w.SOUTH, 1500); await go(w, 'down the street again and out on to the rock', [...NORTH].reverse()); }],
  ['bench', 60, async (w) => { await w.put([-187, Y, -163.6], w.EAST, 1500); await w.e.walk(-184.8, -162.2, .5, 8, { flat: true }); const v = await w.until((q) => q.use, 6), had = v.xp; w.check('one may look out from the bench', !!v.use, w.text(v)); await w.key('KeyE'); await w.wait(3000); await w.shot?.('bench'); const n = await w.until((q) => q.xp > had, 6); w.check('and has seen it', n.xp > had || n.level > v.level || n.coins > v.coins, w.text(n)); }],
  ['key', 150, async (w) => {
    await w.put([-187.4, Y, -183.8], w.SOUTH, 2000); const had = await paid(w); await w.e.walk(...DOORS[0], .5, 10, { flat: true }); const v = await w.until((q) => q.use, 5); if (!w.check('somebody has lost a key', !!v.use, w.text(v))) return; await w.key('KeyE'); await w.wait(1200);
    for (const [x, z] of [DOORS[0], DOORS[1], DOORS[4], DOORS[2], DOORS[5], DOORS[3]]) { await w.e.walk(-187.2, z, .7, 10, { flat: true }); await w.e.walk(x, z, .5, 6, { flat: true }); const q = await w.until((u) => u.use, 3); if (!w.check(`he may knock at ${x}, ${z}`, !!q.use, w.text(q))) continue; await w.key('KeyE'); await w.wait(5500); if ((await paid(w)) > had) break; }
    w.check('behind one of them it is missed, and that is paid', (await paid(w)) > had, w.text(await w.is())); w.say('   it says:', await w.words());
  }],
  // (without a leap: whoever roams leaps over any rail he likes)
  ['rails', 90, async (w) => { for (const [x, z, to] of [[-186.2, -197, w.EAST], [-189.2, -196.9, w.WEST], [-187.6, -197.4, w.NORTH], [-185, -160.8, w.SOUTH], [-184, -161.5, w.EAST]]) { await w.put([x, Y + .05, z], to, 900); await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(1800); await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(500); const v = await w.is(); w.check(`the rail before ${x}, ${z} holds him at a run`, Math.abs(v.y - Y) < .5 && Math.hypot(v.x - x, v.z - z) < 4.5, w.text(v)); } }],
  // out through the gap between the third and the fourth pair of doors, and down the city's own stair tower as far as it goes
  ['tower', 240, async (w) => {
    await w.put([-187.2, Y + .05, -179.3], w.EAST, 3000); const way = await w.p.evaluate(() => window.one.game.fight.nav.path({ x: -187.2, y: 400.1, z: -179.3 }, { x: -169.3, y: 325, z: -184.4 })?.map((q) => [q.x, q.y, q.z]) ?? null); if (!way) { w.say('   no floor leads down there'); return; } w.say(`   ${way.length} corners`);
    for (const [i, [x, y, z]] of way.entries()) { await w.e.walk(x, z, .5, 9, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.6 || Math.abs(v.y - y) > 1.8) { w.check(`down the tower: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`); return; } } w.check('down the whole tower', true, w.text(await w.is())); w.say('   the map says', await names(w));
  }],
  ['again', 120, async (w) => { await w.put([-187.4, Y + .05, -183.8], w.NORTH, 2000); await w.again('the last street'); }],
];
