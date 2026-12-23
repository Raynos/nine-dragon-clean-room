// From Station Road to Red Door on foot, by somebody who has just begun: from the station's stop along the road to the gap in its northern railing, down the public stair (58 m, nine storeys)
// to the ledge, through Red Door's gate to its stop, and all the way back. And that the railings of head, stair and ledge hold a sprint and leaps.
export const opens = ['stair-to-red-door'];
const TOP = 250, LOW = 192, STOREY = 58 / 9;
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key from corner to corner; he is given his life back at each, for it is the way that is asked about and not the fights on it */
const go = async (w, what, way) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) {
    await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - y) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
const back = (way) => [...way].reverse();
/** the road, from the stop to the gap in the railing and in to the stair's head */
const ROAD = [[178, TOP, 13], [173, TOP, 9.5], [170.5, TOP, 3.5], [167.5, TOP, -2], [165, TOP, -8], [160, TOP, -20], [154, TOP, -31], [146, TOP, -40], [141.5, TOP, -46], [138.6, TOP, -52.4], [134.2, TOP, -53], [133.6, TOP, -49.6], [131.4, TOP, -46.6], [128.4, TOP, -42.6]];
/** one storey, from its upper landing over the gorge to the rock and on to the lower one: down by the flight at the city's side, and back by the other */
const DOWN = Array.from({ length: 9 }, (_, i) => TOP - i * STOREY).flatMap((y) => { const [p, q] = y - STOREY < 208 ? [[134.13, -39.9], [132.04, -41.75]] : [[134.5, -40.33], [132.41, -42.17]]; return [[128.5, y, -37.7, .6], [q[0] + .55, y - STOREY / 2, q[1] - .6, .6], [p[0] + .55, y - STOREY / 2, p[1] - .6, .6], [130.6, y - STOREY, -35.9, .6]]; });
/** the ledge, Red Door's gate and its terrace up to the stop */
const LEDGE = [[130.5, LOW, -27.5], [131.6, LOW, -20], [134.5, LOW, -14.4], [141.5, LOW, -13.4], [150, LOW, -13], [154.6, LOW, -9.4], [157, LOW, -3.4], [160, LOW, 4.5], [163, LOW, 10], [166.5, LOW, 15], [169.5, LOW, 20.5], [166.5, LOW, 26], [162, LOW, 30], [157.5, LOW, 34], [158.5, LOW, 41.5], [161.5, LOW, 47], [165, LOW, 51.5], [170.1, LOW, 57.6]];
/** he sprints from `at` and leaps three times: how far he moved, his lowest, and where he is */
async function run(w, at, facing) {
  await w.put(at, facing, 900); let far = 0, low = Infinity, v = {}; await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(150);
  for (let i = 0; i < 16; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); v = await w.is(); far = Math.max(far, Math.hypot(v.x - at[0], v.z - at[2])); low = Math.min(low, v.y); }
  await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(900); return { far, low, v: await w.is() };
}

export default [
  ['road', 260, async (w) => { if (!(await w.arrives('station-road/travel'))) return; await w.wait(1500); await go(w, 'from the station along the road and through the gap to the stair\'s head', ROAD); }],
  ['down', 260, async (w) => { await w.put([131.4, TOP + .1, -46.6], 0, 2000); await go(w, 'down all nine storeys to the ledge', DOWN); }],
  ['ledge', 200, async (w) => { await w.put([130.6, LOW + .1, -35.9], 0, 2000); await go(w, 'over the ledge, through the gate and to Red Door\'s stop', LEDGE); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['back', 200, async (w) => { await w.put([LEDGE.at(-1)[0], LOW + .1, LEDGE.at(-1)[2]], Math.PI, 2000); await go(w, 'back over the ledge to the stair\'s foot', back(LEDGE)); }],
  ['up', 300, async (w) => { await w.put([130.6, LOW + .1, -35.9], Math.PI, 2000); await go(w, 'up all nine storeys', back(DOWN)); await go(w, 'and out to the road again', back(ROAD)); }],
  ['again', 120, async (w) => { await w.put([130.5, LOW + .1, -27.5], 0, 2000); await w.again('the ledge'); }],
  ['holds', 200, async (w) => {
    for (const [what, x, y, z, tx, tz, deep] of [['the ledge\'s railing in the west', 128, LOW, -27, 118, -20], ['the ledge\'s railing in the south', 133.4, LOW, -14, 126, -8], ['the head\'s railing at the drop', 132.4, TOP, -48.6, 125, -52], ['the head\'s railing at the well', 133.4, TOP, -48.4, 137, -42], ['the stair\'s street at 230', 125.8, 230.67, -38.2, 118, -43], ['the stair\'s street at 211', 128.6, 211.33, -35.8, 134, -30], ['the road beside the gap', 129, TOP, -55.6, 124, -48]]) {
      const { far, low, v } = await run(w, [x, y + .1, z], Math.atan2(tx - x, tz - z)); w.check(`${what} holds him`, far > .5 && low > y - (deep ?? 1.5) && v.hp > 0, `moved ${far.toFixed(1)} m, lowest ${low.toFixed(1)}, ${w.text(v)}`); }
  }],
];
