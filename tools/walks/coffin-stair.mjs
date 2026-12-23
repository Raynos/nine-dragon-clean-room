// The public stair on the gorge's western side by somebody who has just begun: from The Well's stop over the Long Line and the steel stair, down to the ledge at 180 and over the bridge to Coffin Row's
// stop; all the way back up past The Well to Kitchen Line, and from there down to The Well again. And that the railings of its streets, landings and passages hold a sprint and leaps.
export const opens = ['coffin-stair'];
const STOREY = 17.5 / 3, HEAD = 250, WELL = 215, FOOT = 180, back = (way) => [...way].reverse();
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key from corner to corner; he is given his life back at each, for it is the way that is asked about and not the fights on it */
const go = async (w, what, way) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) {
    await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - y) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
/** the Long Line from the toll yard round its bend, and down to the mouth of the steel stair */
const LINE = [[-60, 211, -.7], [-94, 211, -.9], [-118, 211, -11.3], [-138, 211, -20.6], [-140.6, 211, -24.8]], STEEL = [[-138, 211.4, -26.8], [-131, 215.2, -30], [-127, WELL, -33.6]];
/** the stair from `high` down to `low`: over each landing at the gorge to the rock by the flight at the rock's side, and on by the other */
const down = (high, low) => Array.from({ length: Math.round((high - low) / STOREY) }, (_, i) => high - i * STOREY).flatMap((y) => [[-126.4, y, -36.4, .6], [-130.95, y - STOREY / 2, -40.95, .6], [-128.95, y - STOREY / 2, -42.95, .6], [-124.4, y - STOREY, -38.4, .6]]);
/** out to Kitchen Line past the parapets */ const PASSAGE = [[-127, HEAD, -34], [-129.8, HEAD, -34.7], [-134.4, HEAD, -39.3], [-138.6, HEAD, -43.6], [-143, HEAD, -46.4]];
/** the ledge at 180 with the gate between the two stairs, down the public stair and over the stepped bridge into Coffin Row */
const on = (s) => [-102.3 + 0.4013 * s, -49.6 + 0.9159 * s], LEDGE = [[-122.8, FOOT, -37.8], [-119.8, FOOT, -39.6], [-117, FOOT, -39.6], [-113.4, FOOT, -41.9], [-108.8, FOOT, -39.8], [-103.8, FOOT, -36.4], [-101, FOOT, -32.5]];
const follows = async (w, a, b, what) => { const way = await w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [a, b]); if (!w.check(`there is a way ${what}`, !!way?.length)) return; await go(w, what, [...way, [...b, .8]]); };
const STREET = [on(12.4)[0], 162.55, on(12.4)[1]], BRIDGE = [[...at3(on(8.6), 161.2)], [...at3(on(4), 160.2)], [...at3(on(.3), 158.2)], [-101.4, 158.2, -53.4]];
function at3([x, z], y) { return [x, y, z]; }
/** he sprints from `at` and leaps three times: how far he moved, his lowest, and where he is */
async function run(w, at, facing) {
  await w.put(at, facing, 900); let far = 0, low = Infinity, v = {}; await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(150);
  for (let i = 0; i < 16; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); v = await w.is(); far = Math.max(far, Math.hypot(v.x - at[0], v.z - at[2])); low = Math.min(low, v.y); }
  await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(900); return { far, low, v: await w.is() };
}

export default [
  ['line', 200, async (w) => { if (!(await w.arrives('the-well/stop'))) return; await w.put([-42.5, 211.05, -.7], w.WEST, 1500); await go(w, 'over the Long Line and up the steel stair to the street at 215', [...LINE, ...STEEL]); }],
  ['down', 200, async (w) => { await go(w, 'down six storeys to the ledge at 180', down(WELL, FOOT)); await go(w, 'through the gate and along the ledge', LEDGE); }],
  ['row', 200, async (w) => { await follows(w, [-101, 180.05, -32.5], STREET, 'down the stair from the ledge'); await go(w, 'over the stepped bridge into Coffin Row', BRIDGE); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['back', 260, async (w) => { await go(w, 'back over the bridge', [...back(BRIDGE), STREET]); await follows(w, STREET, [-101, 180.05, -32.5], 'up to the ledge'); await go(w, 'along the ledge and through the gate', back(LEDGE)); await go(w, 'up twelve storeys to Kitchen Line\'s height', back(down(HEAD, FOOT))); await go(w, 'and out to Kitchen Line', PASSAGE); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['kitchen', 260, async (w) => { await go(w, 'from Kitchen Line to the stair\'s head', back(PASSAGE)); await go(w, 'down six storeys to the street at 215', down(HEAD, WELL)); await go(w, 'over the steel stair to The Well\'s deck and back to the yard', [...back(STEEL), ...back(LINE), [-42.5, 211, -.7]]); }],
  ['again', 120, async (w) => { await w.put([-125, WELL + .1, -35], Math.PI / 4, 2000); await w.again('the street at 215'); }],
  ['holds', 260, async (w) => {
    for (const [what, x, y, z, tx, tz] of [['the northern end of the street at 197', -124.5, 197.5, -36, -120, -41], ['the southern end of the street at 232', -128, 232.5, -32.5, -131, -29], ['the street at 250, to the gorge', -125, HEAD, -34.5, -118, -28], ['the passage to the gorge', -135, HEAD, -39.5, -142, -33], ['the passage to the stair', -135.5, HEAD, -40.8, -129, -47], ['the landing at 203', -125.4, 203.33, -37.5, -118, -30], ['the landing\'s end at 221', -124.6, 220.83, -38, -119, -43], ['the steel stair to the north', -134.7, 213, -28.3, -138, -35], ['the steel stair\'s head to the south', -130, 215.1, -30, -127, -22], ['the foot, to the south', -128, FOOT, -32.6, -131, -28]]) {
      const { far, low, v } = await run(w, [x, y + .1, z], Math.atan2(tx - x, tz - z)); w.check(`${what} holds him`, far > .4 && low > y - 3.2 && v.hp > 0, `moved ${far.toFixed(1)} m, lowest ${low.toFixed(1)}, ${w.text(v)}`); }
  }],
];
