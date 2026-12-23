// From Red Door down to the Drowned Market on foot, by somebody who has just begun: from Red Door's stop to the gate at its terrace's northern end, down the public stair to the street at 124, over it to the
// other stair and down that one to the lane on the gorge's floor, in to the market's stop; and all the way back up. And that the railings of its streets hold a sprint and leaps.
export const opens = ['stair-below-red-door'];
const HEAD = 192, MID = 124, FOOT = 64, UP = 17 / 3, LOW = 20 / 3, back = (way) => [...way].reverse();
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key from corner to corner; he is given his life back at each, for it is the way that is asked about and not the fights on it */
const go = async (w, what, way) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) {
    await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - y) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
const follows = async (w, a, b, what) => { const way = await w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [a, b]); if (!w.check(`there is a way ${what}`, !!way?.length)) return; await go(w, what, [...way, [...b, .8]]); };
/** the upper stair, a storey from the landing at the gorge to the one at the rock and back by the other flight; and the lower one */
const UPPER = [[134.9, HEAD, 21.9], ...Array.from({ length: 12 }, (_, i) => HEAD - i * UP).flatMap((y) => [[137, y, 20.9, .6], [141.4, y - UP / 2, 18.5, .6], [142.1, y - UP / 2, 20.9, .6], [137.4, y - UP, 23.6, .6]])];
const LOWER = Array.from({ length: 9 }, (_, i) => MID - i * LOW).flatMap((y) => [[126.4, y, 39.1, .6], [131, y - LOW / 2, 35.5, .6], [132, y - LOW / 2, 37, .6], [128, y - LOW, 40.8, .6]]);
/** the street at 124 from one stair to the other, before the house in its middle */ const OVER = [[134.8, MID, 24.2], [131, MID, 30.6], [126.8, MID, 34.4], [122.6, MID, 36.8], [124, MID, 39.6]];
/** through the gate into the lane */ const LANE = [[127.6, FOOT, 42.4], [128.2, FOOT, 48.6]];
const TERRACE = [134.9, 192.05, 21.9], STOP = [170.1, 192.05, 57.6];
/** he sprints from `at` and leaps three times: how far he moved, his lowest, and where he is */
async function run(w, at, facing) {
  await w.put(at, facing, 900); let far = 0, low = Infinity, v = {}; await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(150);
  for (let i = 0; i < 16; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); v = await w.is(); far = Math.max(far, Math.hypot(v.x - at[0], v.z - at[2])); low = Math.min(low, v.y); }
  await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(900); return { far, low, v: await w.is() };
}


export default [
  ['terrace', 200, async (w) => { if (!(await w.arrives('red-door/stop'))) return; await w.wait(1500); await follows(w, STOP, TERRACE, 'from the stop to the stair\'s gate'); }],
  ['upper', 280, async (w) => { await w.put(TERRACE, 2.1, 2000); await go(w, 'down twelve storeys to the street at 124', UPPER); }],
  ['lower', 280, async (w) => { await w.put([137.2, MID + .1, 23.6], -2, 2000); await go(w, 'over the street at 124 to the other stair', OVER); await go(w, 'down nine storeys to the gorge\'s floor', LOWER); await go(w, 'through the gate into the lane', LANE); }],
  ['market', 260, async (w) => { const stop = await w.p.evaluate(() => window.one.mmo.area?.name ?? null); w.say('   the map says', stop); await w.put([128.2, FOOT + .1, 48.6], 0, 2000); await follows(w, [128.2, FOOT + .05, 48.6], [140, FOOT + .05, 72], 'along the lane towards the Drum'); }],
  ['back', 280, async (w) => { await w.put([128.2, FOOT + .1, 48.6], Math.PI, 2000); await go(w, 'back through the gate', back(LANE)); await go(w, 'up nine storeys to the street at 124', back(LOWER)); await go(w, 'back over the street', back(OVER)); }],
  ['up', 280, async (w) => { await w.put([137.4, MID + .1, 23.6], Math.PI, 2000); await go(w, 'up twelve storeys to Red Door\'s terrace', back(UPPER)); await follows(w, TERRACE, STOP, 'and on to Red Door\'s stop'); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['again', 120, async (w) => { await w.put([126.8, MID + .1, 34.4], 0, 2000); await w.again('the street at 124'); }],
  ['holds', 280, async (w) => {
    for (const [what, x, y, z, tx, tz] of [['the street at 175, at its northern end', 137.8, 175, 29, 141, 34], ['the street at 158, at its southern end', 134.6, 158, 23.4, 132, 19], ['the street at 124, at the back', 127.5, MID, 30.6, 125, 25], ['the street at 124, at its corner', 120.4, MID, 34.6, 118, 30], ['the street at 124, by the other stair', 125, MID, 42.6, 128, 47], ['the street at 104', 125, 104, 42.6, 128, 47], ['the street at 84, at its southern end', 120.6, 84, 36.4, 117, 32], ['the landing at 97', 126, 97.33, 40, 121, 45]]) {
      const { far, low, v } = await run(w, [x, y + .1, z], Math.atan2(tx - x, tz - z)); w.check(`${what} holds him`, far > .4 && low > y - 3.6 && v.hp > 0, `moved ${far.toFixed(1)} m, lowest ${low.toFixed(1)}, ${w.text(v)}`); }
  }],
];
