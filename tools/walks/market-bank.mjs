// The bank at the foot of the wall stair, by keys: in from the Drowned Market's lane, across it and up to the stair's first landing and back; into the corner; and that its walls and shutters
// hold a sprint and leaps. Then up the stair into Sparrow Town, as far as its lower street, and down again. Bank and stair are opened for this walk alone.
export const save = 'after-mission-6', as = { level: 6, coins: 100 }, opens = ['market-bank', 'sparrow-town-steps', 'sparrow-town', 'sparrow-town-below'];
const Y = 64.05;
const go = async (w, what, way) => { for (const [i, [x, z, near = .6]] of way.entries()) { await w.e.walk(x, z, near, 10, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };
/** he sprints from `at` and leaps three times; where he is then, and how far he moved */
async function run(w, at, facing) {
  await w.put(at, facing, 700); let far = 0, low = Infinity, v = {}; await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(170);
  for (let i = 0; i < 16; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); v = await w.is(); far = Math.max(far, Math.hypot(v.x - at[0], v.z - at[2])); low = Math.min(low, v.y); }
  await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(500); return { far, low, v: await w.is() };
}
export default [
  ['open', 150, async (w) => { if (!(await w.open('?city=city'))) return; await w.put([189.2, Y, 181], w.EAST, 4000); const v = await w.is(); w.check('he stands on the bank', Math.abs(v.y - 64) < .3 && Math.abs(v.x - 189.2) < 1.5, w.text(v)); }],
  ['up', 60, async (w) => {
    await w.put([189, Y, 181], w.EAST, 800); await go(w, 'from the gate up the first flight', [[192.4, 181.4], [197.8, 181.2, .8]]); const v = await w.is(); w.check('he is at the landing', v.y > 66.4, w.text(v));
    await go(w, 'and back down to the gate', [[192.4, 181.4], [189, 181]]); const b = await w.is(); w.check('he is on the bank again', Math.abs(b.y - 64) < .3, w.text(b));
  }],
  ['corner', 60, async (w) => { await w.put([190.6, Y, 181], w.EAST, 800); await go(w, 'into the corner where the porters rest', [[192, 184.6], [195.4, 186.2, .8]]); await go(w, 'and out of it to the lane\'s door', [[192, 185.4], [190.94, 187.4, .8]]); }],
  // the seam at the first landing, five flights on to the lower street (y 84), and back: he must never be set back
  ['stair', 150, async (w) => {
    const E = [[197.9, 181.3, .7], [199.2, 180.9, .6], [199.2, 178.7, .6]], W = [[193.6, 178.5, .7], [192.1, 178.7, .6], [192.1, 181.3, .6]], up = [...E, ...W, ...E, ...W, ...E, ...W];
    await w.put([190.6, Y, 181.2], w.EAST, 800); await go(w, 'from the bank up to Sparrow Town\'s lower street', up); const v = await w.is(); w.check('he is up there', Math.abs(v.y - 84) < .4, w.text(v));
    await go(w, 'and all the way down to the bank', [...up.slice(0, -1).reverse(), [190.6, 181.2]]); const b = await w.is(); w.check('he is on the bank', Math.abs(b.y - 64) < .3, w.text(b));
  }],
  // walls and shutters; a leap in which he never moved proves nothing
  ['holds', 150, async (w) => {
    for (const [what, x, z, tx, tz] of [['the wall north of it', 191, 177.4, 180, 177.4], ['the wall south of it', 191, 186, 180, 186], ['the northern wall', 190.2, 179.6, 190.2, 168], ['the lane\'s shutter', 190.94, 185, 190.94, 196], ['the lane\'s shutter at its end', 193, 185.2, 193.2, 196], ['the houses\' backs', 195, 184.9, 195, 196]]) {
      const { far, low, v } = await run(w, [x, Y, z], Math.atan2(tx - x, tz - z)); w.check(`${what} holds him`, far > .5 && low > 63.5 && v.x > 188 && v.x < 203 && v.z > 176 && v.z < 188.6 && v.y < 68, `moved ${far.toFixed(1)} m, lowest ${low.toFixed(1)}, ${w.text(v)}`); }
  }],
];
