// Sparrow Town's bird market and the public stair above it, by keys: from the stairs beside the first street up onto the long roof, down it to its southern rail, up to the ledge and along it and back;
// then the whole stair, 126 m, to the ring road and down again; the two gangs, and what is sold.
export const opens = ['bird-market', 'east-stairs'];
const Y = 124.05, LEDGE = 131.5, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const go = async (w, what, way, tall = 1.2) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - y) > tall) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${y}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const back = (way) => way.slice(0, -1).reverse();
/** the flights: always up by the southern lane to the rock, and by the northern one back to the gorge. (level, the lanes' x at the rock and at the gorge) */
const FLIGHT = 2.8335, HIGH = 3.2222;
const up = (from, turns, rise, rock, gorge) => Array.from({ length: turns }, (_, i) => { const y = from + 2 * rise * i, r = rock + i * .15; return [[gorge + .4, y, 181], [r, y + rise, 180.6], [r, y + rise, 178.3], [gorge, y + 2 * rise, 178.6]]; }).flat();
const LOW = [[196.4, 104, 182, .7], [201.6, 107.3, 181], [201.6, 107.3, 178.4], [195, 110.7, 178.7], [195, 110.7, 181], [201.8, 114, 180.8], [201.8, 114, 178.2], [195, 117.3, 178.7], [195, 117.3, 181.2], [202, 120.7, 180.8], [202, 120.7, 178.2], [194.6, 124, 178.8]];
const STREET = [[193, Y, 186.5], [192.8, Y, 196], [192.6, Y, 205], [192, Y, 212], [192.8, Y, 222], [194.4, Y, 232], [194, Y, 245]], STAIR = [[197.8, Y, 238.4], [197.8, 127.7, 230.6, .5], [197.8, LEDGE, 223.6, .5], [200.2, LEDGE, 223.4], [199.9, LEDGE, 212], [199.6, LEDGE, 192]];
const CLIMB = [
  ...up(124, 3, FLIGHT, 202.6, 196.6), [193.6, 141, 178.6], ...up(141, 3, FLIGHT, 203.6, 197.6), [193.6, 158, 178.6], ...up(158, 3, FLIGHT, 204.6, 198.4), [193.6, 175, 178.6], ...up(175, 3, FLIGHT, 205.6, 199.4), [199.6, 192, 178.6],
  ...up(192, 3, HIGH, 210, 202.8), [201, 211.4, 178.4], ...up(211.33, 3, HIGH, 211, 202.8), [201, 230.7, 178.4], ...up(230.67, 3, HIGH, 211.6, 202.8), [201, 250, 178], [201, 250, 174.8], [211, 250, 174.6]];
const gang = async (w, id, at, facing) => { await w.put(at, facing, 2500); for (let i = 0; i < 2; i++) { await w.until((q) => q.men, 60, id); if (!(await w.gang(id, at, facing, { pays: false }))) return; await w.wait(2500); } };
const buys = async (w, what, at, facing) => { await w.put(at, facing, 3000); const v = await w.is(); w.check(what, !!v.use, w.text(v)); };
export default [
  ['market', 300, async (w) => {
    if (!(await w.arrives('sparrow-town-steps/upper'))) return; await w.wait(1500);
    if (!(await go(w, 'up the stair from the first street onto the long roof', LOW, 2))) return; if (!(await go(w, 'down the bird market to its southern rail', STREET))) return;
    if (await go(w, 'up to the ledge and along it', STAIR)) await go(w, 'and down again', back(STAIR)); await go(w, 'back to the public stair', back(STREET)); await go(w, 'and down to the first street', back(LOW), 2);
  }],
  ['stair', 400, async (w) => { await w.put([194.6, 124.05, 179], Math.PI / 2, 3000); if (await go(w, 'up the whole stair to the ring road', CLIMB, 2)) await go(w, 'and down it to the market', back(CLIMB), 2); }],
  ['gangs', 300, async (w) => { await gang(w, 'bird-market.twigs', [195.2, Y, 238], 0); await gang(w, 'east-stairs.toll', [196.6, 192.05, 180.6], Math.PI); }],
  ['shops', 90, async (w) => { await buys(w, 'the tea house has something to sell', [199.9, Y, 200.6], Math.PI / 2); await buys(w, 'and the noodle counter on the stair', [193.24, 158.05, 177.33], 1.637); }],
];
