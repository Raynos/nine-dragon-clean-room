// From Goodnight Bridge to the Four Towers on foot, by somebody who has just begun: from the bridge's stop through the hall, along the street of homes in the east, over the square of
// lanterns, down the iron stair, over the ball court and its pipe, and through the southern end of Tower Road to the towers' stop; and all the way back. And that its railings hold a sprint and leaps.
export const opens = ['goodnight-bridge-east', 'goodnight-bridge-end'];
const DECK = 337.75, LOW = 330.05, back = (way) => [...way].reverse(), q = (x, a = 0, near = .9) => [x, DECK, -61 + a, near];
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key from corner to corner; he is given his life back at each, for it is the way that is asked about and not the fights on it */
const go = async (w, what, way) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) {
    await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - y) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
const follows = async (w, a, b, what) => { const way = await w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [a, b]); if (!w.check(`there is a way ${what}`, !!way?.length)) return; await go(w, what, [...way, [...b, .8]]); };
/** out of the hall and along the homes */ const EAST = [q(32), q(48), q(66), q(84), q(103)], END = [q(112), q(130), q(149, -1)];
/** over the square to the stair's head */ const SQUARE = [q(161.3), q(168), [173.2, DECK, -70.4, .6], [174, DECK, -73, .5]];
/** down the stair, round its foot, and back under it */ const DOWN = [[176.8, 337.5, -73.6, .5], [188.2, 330.4, -78.2, .5], [189.8, LOW, -78.8, .4], [190.4, LOW, -76.6, .4], [187, LOW, -75.2, .5], [178.2, LOW, -79.6, .6]];
/** through the court: in at its eastern gap, over the stile, out at the western one */ const COURT = [[176.2, LOW, -81.4, .4], [174, 330.5, -82.6, .5], [170.1, 330.5, -84.9, .3], [168.95, 332.46, -88.05, .4], [167.7, 330.5, -91.5, .4], [166.9, 330.5, -92.9, .4], [165.2, LOW, -93.9, .5]];
/** the lane between the tower and the hedge, and out on to Tower Road */ const LANE = [[159, LOW, -96.7, .6], [155.3, LOW, -95, .4], [146, LOW, -94.1, .6], [137.2, LOW, -94.4, .6], [136.6, 330, -100, .6]];
const HALL = [-31, DECK + .05, -61], HEAD = [136.6, 330.1, -100], BRIDGE = 'goodnight-bridge/stop', TOWERS = 'four-towers/stop';
/** he sprints from `at` and leaps three times: how far he moved, his lowest, and where he is */
async function run(w, at, facing) {
  await w.put(at, facing, 3200); /* (from the court to the slot it is 120 m: the railings there have to come first) */ let far = 0, low = Infinity, v = {}; await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(150);
  for (let i = 0; i < 16; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); v = await w.is(); far = Math.max(far, Math.hypot(v.x - at[0], v.z - at[2])); low = Math.min(low, v.y); }
  await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(900); return { far, low, v: await w.is() };
}
const spotOf = (w, stop) => w.p.evaluate((id) => { const m = window.one.game.marks[id].at; return [m.x, m.y, m.z]; }, stop), says = async (w) => w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null));
export default [
  ['hall', 280, async (w) => { if (!(await w.arrives(BRIDGE))) return; await w.wait(1500); await follows(w, await spotOf(w, BRIDGE), HALL, 'to the hall'); await follows(w, HALL, [0, DECK + .05, -61], 'through the hall\'s first half'); await follows(w, [0, DECK + .05, -61], [31, DECK + .05, -61], 'through its second half'); await says(w); }],
  ['east', 280, async (w) => { await go(w, 'along the street of homes', EAST); await go(w, 'under the last house to the square', END); await says(w); }],
  ['down', 280, async (w) => { await go(w, 'over the square of lanterns to the stair', SQUARE); await go(w, 'down the stair and round its foot', DOWN); await says(w); }],
  ['court', 280, async (w) => { await go(w, 'over the court and its pipe', COURT); await go(w, 'through the lane to Tower Road', LANE); await follows(w, HEAD, await spotOf(w, TOWERS), 'up Tower Road to the stop'); await says(w); }],
  ['back', 280, async (w) => { await follows(w, await spotOf(w, TOWERS), HEAD, 'back down Tower Road'); await go(w, 'in through the lane', back(LANE)); await go(w, 'back over the court', back(COURT)); await go(w, 'under the stair and up it', back(DOWN)); await go(w, 'over the square', back(SQUARE)); }],
  ['home', 280, async (w) => { await go(w, 'back along the homes', back([...EAST, ...END])); await follows(w, [31, DECK + .05, -61], [0, DECK + .05, -61], 'into the hall'); await says(w); }],
  ['again', 200, async (w) => { await w.put([161, DECK + .1, -58], 0, 2000); await w.again('the square of lanterns'); await w.put([173, 330.6, -84], 0, 2000); await w.again('the court'); }],
  ['holds', 280, async (w) => {
    for (const [what, x, y, z, tx, tz] of [['the slot\'s railing', 59.2, DECK, -53.5, 59.2, -40], ['the nook\'s railing', 92.9, DECK, -69, 93.4, -84], ['the square, to the south', 160, DECK, -53.5, 160.5, -40], ['the square, to the east', 173, DECK, -60.2, 186, -60.6], ['the square, to the north', 163, DECK, -68, 163.4, -84], ['the annex, to the west', 172, DECK, -73.6, 160, -73.9], ['the annex, to the north', 173, DECK, -74, 173.2, -86], ['the stair\'s side', 180, 335.4, -74.9, 176, -84], ['the court, to the north', 163.4, 330.5, -78, 157, -67], ['the court, to the east', 178, 330.5, -92, 184, -102], ['the wall by the pier', 174, LOW, -73.2, 174.3, -60], ['the last lane\'s wall', 142, LOW, -93.4, 142, -80], ['the lane\'s western end', 134, LOW, -93.6, 122, -93.4]]) {
      const { far, low, v } = await run(w, [x, y + .1, z], Math.atan2(tx - x, tz - z)); w.check(`${what} holds him`, low > y - (what.includes('stair') ? 5.6 : .7) && v.hp > 0, `moved ${far.toFixed(1)} m, lowest ${low.toFixed(1)}, ${w.text(v)}`); }
  }],
];
