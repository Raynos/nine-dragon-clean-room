// From the Four Towers up to the Kite Roofs on foot, by somebody who has just begun: from the towers' stop through the gap in the forecourt's wall, up the public stair on the cliff, twelve storeys, and out over
// the last street to the Kite Roofs' stop; and all the way back down. (Leaps off its edges: leaps-down.mjs)
export const opens = ['kite-stair'];
const LOW = 330, STOREY = 65 / 12, back = (way) => [...way].reverse();
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key from corner to corner; he is given his life back at each, for it is the way that is asked about and not the fights on it */
const go = async (w, what, way) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) {
    await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - y) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
const follows = async (w, a, b, what) => { const way = await w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [a, b]); if (!w.check(`there is a way ${what}`, !!way?.length)) return; await go(w, what, [...way, [...b, .8]]); };
/** through the gap to the first flight */ const IN = [[152.6, LOW, -105, .5], [156.6, LOW, -105, .5], [160.6, LOW, -102.2, .5]];
/** a storey: by the southern flight to the rock, and back by the northern one */ const storeys = (from, to) => Array.from({ length: to - from }, (_, i) => LOW + (from + i) * STOREY).flatMap((y) => [[161.9, y, -101.95, .5], [167.4, y + STOREY / 2, -103.1, .5], [167.2, y + STOREY / 2, -105.7, .5], [161.2, y + STOREY, -104.7, .5]]);
/** over the last street to the Kite Roofs' own */ const OUT = [[159, 395, -106], [160.6, 395, -108.7], [170.6, 395, -110.7], [174.4, 395, -111.4]];
const TOWERS = [152.6, LOW + .1, -105], STOP = 'kite-roofs/stop';

const spotOf = (w, stop) => w.p.evaluate((id) => { const m = window.one.game.marks[id].at; return [m.x, m.y, m.z]; }, stop);
export default [
  ['foot', 280, async (w) => { if (!(await w.arrives('four-towers/stop'))) return; await w.wait(1500); await follows(w, await spotOf(w, 'four-towers/stop'), TOWERS, 'to the gap in the forecourt\'s wall'); await go(w, 'through the gap to the first flight', IN); }],
  ['lower', 280, async (w) => { await go(w, 'up the first six storeys', storeys(0, 6)); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['upper', 280, async (w) => { await go(w, 'up the last six', storeys(6, 12)); await go(w, 'over the last street to the Kite Roofs', OUT); await follows(w, [174.4, 395.1, -111.4], await spotOf(w, STOP), 'to the Kite Roofs\' stop'); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['back', 280, async (w) => { await follows(w, await spotOf(w, STOP), [174.4, 395.1, -111.4], 'from the stop back to the stair\'s mouth'); await go(w, 'in over the last street', back(OUT)); await go(w, 'down six storeys', back(storeys(6, 12))); }],
  ['down', 280, async (w) => { await go(w, 'down the other six', back(storeys(0, 6))); await go(w, 'out through the gap', back(IN)); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['again', 120, async (w) => { await w.put([158.6, 362.6, -104.6], 0, 2000); await w.again('the street at 362'); }],
];
