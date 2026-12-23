// Tsui's loft over the plain gate house in the west of Goodnight Bridge, by keys: from the travel stop through the red gate and down the street of homes, in at the door with the cross of tape, up both
// flights, through the way in to her mark, once round past the four racks, and all the way back. And that a sprint and leaps on the landing don't take him over the rail into the stairwell.
export const save = 'after-mission-6', as = { level: 19, coins: 100 }, opens = ['goodnight-bridge'];
const MID = -61, DECK = 337.8, HALF = 341.45, LOFT = 345.15, X = -104;
/** (the set's guards on the street run after him and stood in the stair: here only the way counts) */
const heals = (w) => w.p.evaluate(() => { const { fight } = window.one.game, f = fight.fighter; f.hp = f.maxHp; for (const x of [...fight.foes]) if (x.alive) fight.remove(x); });
const go = async (w, what, way) => {
  for (const [i, [x, q, y, near = .5]] of way.entries()) { await heals(w); await w.e.walk(x, MID + q, near, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - MID - q) > near + .6 || Math.abs(v.y - y) > 1.2) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${y}, ${MID + q}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const STREET = [[-52, -1, DECK], [-62, 0, DECK], [-80, 0, DECK], [-96, 0, DECK], [-100.65, 1.6, DECK]], STAIR = [[-100.4, 5, DECK], [-100.4, 8.25, DECK], [-107.6, 8.25, HALF], [-107.6, 6.4, HALF, .25], [-100.3, 6.4, LOFT, .22], [-100.3, 4.3, LOFT], [X, 4.3, LOFT]], IN = [[X, 1, LOFT], [X, -6.4, LOFT]];
const ROUND = [[-107.05, -5.4, LOFT], [-107.05, -.8, LOFT], [-100.95, -.8, LOFT], [-100.95, -5.4, LOFT], [X, -6.4, LOFT]];
const back = (way) => [...way].reverse();
export default [
  ['there', 200, async (w) => { if (!(await w.arrives('goodnight-bridge/stop'))) return; await w.wait(1500); await go(w, 'down the street of homes to the door', STREET); }],
  ['up', 120, async (w) => { await go(w, 'up both flights', STAIR); await go(w, 'in at the one door, to her mark', IN); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['round', 90, async (w) => { await go(w, 'past the four racks', ROUND); }],
  ['rail', 90, async (w) => { await go(w, 'out to the landing', [[X, 1, LOFT], [X, 4.1, LOFT]]); await w.put([X, LOFT, MID + 4], 0, 900); let low = Infinity; await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); for (let i = 0; i < 16; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); low = Math.min(low, (await w.is()).y); } await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(1200); const v = await w.is(); w.check('a sprint and leaps at the rail end on a floor, alive', v.hp > 0 && v.y > DECK - 1, `lowest ${low.toFixed(1)}; ${w.text(v)}`); await w.put([X, LOFT, MID + 4.2], 0, 900); }],
  ['back', 200, async (w) => { await go(w, 'down the stair', back(STAIR)); await go(w, 'and home along the street', back(STREET)); }],
];
