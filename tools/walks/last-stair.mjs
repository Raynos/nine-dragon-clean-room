// From the Hanging Village up to Engine Row on foot, by somebody who has just begun: from the village's stop up its two rows' stairs to the topmost gallery, over the bridge of planks, up the narrow iron stair on
// the cliff to the rock at 400, past the end of the last street, up the public stair to the row's rail and on to its stop; and all the way back down. (Leaps off its edges: leaps-down.mjs)
export const opens = ['last-stair'];
const LOW = 362.5, ROCK = 400, TOP = 450, FLIGHT = 37.54 / 12, STOREY = 50 / 9, back = (way) => [...way].reverse();
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key from corner to corner; he is given his life back at each, for it is the way that is asked about and not the fights on it */
const go = async (w, what, way) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) {
    await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - y) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
/** (who comes on foot has the ground and the streets round him long before he is there; who is put there falls through what is still being fetched) */
const stands = async (w, [x, y, z]) => w.say('   round him stand', await w.p.evaluate(async (at) => { const c = window.__city, t = performance.now(); if (!c) return 'nobody knows: no city to ask'; await c.ground.round(at); await c.dress.round(at); return `${[...c.dress.all].filter(([, q]) => q !== 'comes' && q !== 'broken').map(([id]) => id).join(', ')} (${((performance.now() - t) / 1000).toFixed(1)} s)`; }, { x, y, z }));
const follows = async (w, a, b, what) => { const way = await w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [a, b]); if (!w.check(`there is a way ${what}`, !!way?.length)) return; await go(w, what, [...way, [...b, .8]]); };
/** from the topmost gallery over the bridge to the narrow stair's lowest landing */ const BRIDGE = [[-175.8, LOW, -155.6, .5], [-176.6, LOW, -159.3, .5], [-177.7, LOW, -162.9, .5], [-178, LOW, -164.8, .5]];
/** two flights of the narrow stair at a time: north by the outer one, south by the inner one. The whole stair leans to the west by some 30 cm for each pair */
const OUTER = [-176.7, -176.7, -177.03, -177.4, -177.78, -178.15], INNER = [-177.95, -178.28, -178.65, -179.03, -179.4, -179.78];
const NARROW = OUTER.flatMap((x, i) => { const y = LOW + 2 * i * FLIGHT, u = INNER[i]; return [[x, y, -164.8, .35], [x, y + FLIGHT, -170.8, .35], [u, y + FLIGHT, -170.8, .35], [u, y + 2 * FLIGHT, -164.8, .35]]; });
/** past the end of the last street and over the rock */ const ACROSS = [[-183.6, ROCK, -164.8], [-188.6, ROCK, -164.6], [-196, ROCK, -161.8], [-203, ROCK, -166], [-210, ROCK, -175.4], [-212.6, ROCK, -181.4]];
/** a storey of the public stair, by its outer flight to the rock and back by the other */ const PUBLIC = Array.from({ length: 9 }, (_, i) => ROCK + i * STOREY).flatMap((y) => [[-213, y, -181.4, .6], [-219, y + STOREY / 2, -180.6, .6], [-218.6, y + STOREY / 2, -178.5, .6], [-212.9, y + STOREY, -178.9, .6]]);
/** out through the row's rail */ const OUT = [[-211.6, TOP, -183.4], [-214.6, TOP, -185.4], [-222, TOP, -185.4], [-227, TOP, -185.4]];
const STOP = [-224.6, TOP + .1, -141], IN = [-227, TOP + .1, -185.4], GALLERY = [-175.6, LOW + .1, -154.2];

export default [
  ['village', 280, async (w) => { if (!(await w.arrives('hanging-village/stop'))) return; await w.wait(1500); await stands(w, GALLERY); await w.put(GALLERY, Math.PI, 1500); await go(w, 'from the topmost gallery over the bridge', BRIDGE); }],
  ['narrow', 280, async (w) => { await go(w, 'up the twelve flights of the narrow stair', NARROW); }],
  ['rock', 200, async (w) => { await go(w, 'past the last street and over the rock', ACROSS); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['public', 280, async (w) => { await go(w, 'up the nine storeys of the public stair', PUBLIC); await go(w, 'and out on to the row', OUT); await follows(w, IN, STOP, 'to Engine Row\'s stop'); }],
  ['back', 280, async (w) => { await follows(w, STOP, IN, 'from the stop back to the stair\'s head'); await go(w, 'in through the rail', back(OUT)); await go(w, 'down the nine storeys', back(PUBLIC)); }],
  ['down', 280, async (w) => { await go(w, 'back over the rock', back(ACROSS)); await go(w, 'down the twelve flights', back(NARROW)); await go(w, 'over the bridge to the village', back(BRIDGE)); w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null)); }],
  ['again', 120, async (w) => { await w.put([-203, ROCK + .1, -166], 0, 2000); await w.again('the rock at 400'); }],
];
