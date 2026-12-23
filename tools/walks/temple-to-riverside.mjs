// From Temple Street's stop to Riverside's on foot, by keys: along the shelf, over the slab to Lady Sung's street, through her gate, down 46 m of stairs to the yard and up on the quay;
// and all the way back. What it joins: Riverside, and by the river bank the Foundry and Black Streets, to the ways from the square. Then leaps at the rails at the slab and at the stair's head.
export const save = 'after-mission-6', as = { level: 8, coins: 100 };
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const mark = (w, name) => w.p.evaluate((id) => { const { x, y, z } = window.one.game.marks[id].at; return [x, y, z]; }, name), says = (w) => w.p.evaluate(() => window.one.mmo.area?.name ?? null);
const go = async (w, what, way, y) => { for (const [i, [x, z, near = .7]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; ${w.text(v)}`); } const v = await w.is(); return w.check(what, Math.abs(v.y - y) < .4, w.text(v)); };
/** the hollow of Temple Street, in the city's metres (src/districts/temple-street/where.ts) */
const T = -31.34 * Math.PI / 180, on = (q, s, near) => [-119 + q * Math.cos(T) + s * Math.sin(T), -q * Math.sin(T) + s * Math.cos(T), near];
const SHELF = [on(2.6, -1), on(2.6, -9), on(2, -14), on(2.4, -22), on(2.4, -27.3)], SLAB = [on(5.2, -27.3, .5), [-98.4, -20.2], [-91.6, -17.6], [-88.6, -19.8], [-86.2, -24.4], [-84.8, -29.6], [-84.4, -31.4, .5]];
/** the stair: both ends of every flight, from the gate down. The flights to the rock and those back lie side by side, one pair over the other: by the landings' middles alone he went up again */
const DOWN = [[-86, -31.9, .5], ...Array.from({ length: 17 }, (_, i) => (i % 2 ? [[-91.2, -36.1, .5], [-85.9, -34.7, .5]] : [[-86.4, -32, .5], [-91.5, -33.4, .5]])).flat()], LANE = [[-85, -36.4], [-82.6, -41], [-79, -46], [-73.4, -50]];
export default [
  ['there', 230, async (w) => {
    if (!(await w.arrives('temple-street/stop'))) return; await w.wait(1200); if (!(await go(w, 'along Temple Street to the shelf', [on(1.6, 12), on(2.8, 4), ...SHELF], 110))) return;
    if (!(await go(w, 'over the slab and along Lady Sung\'s street to her gate', SLAB, 110))) return; w.say('   the map says', await says(w)); if (!(await go(w, 'down the public stair', DOWN, 66.6))) return;
    if (!(await go(w, 'along the lane to the yard', LANE, 64))) return; const [x, , z] = await mark(w, 'riverside/stop'); await go(w, 'to Riverside\'s stop', [[-70.6, -58], [-66.6, -67], [x, z, 1.2]], 64); w.say('   the map says', await says(w));
  }],
  ['back', 260, async (w) => {
    const a = await w.is(); if (a.y > 70 || a.z > -60) await w.put([-68.4, 64.1, -74], 0, 2000); if (!(await go(w, 'back through the yard to the stair\'s foot', [[-66.6, -67], [-70.6, -58], ...[...LANE].reverse()], 64))) return;
    if (!(await go(w, 'up the stair to the gate', [...DOWN].reverse(), 110))) return; if (!(await go(w, 'along her street and over the slab', [...SLAB].reverse(), 110))) return; await go(w, 'and along the shelf into Temple Street', [...SHELF].reverse(), 110); w.say('   the map says', await says(w));
  }],
  ['leaps', 90, async (w) => {
    for (const [what, at, turn] of [['the slab\'s northern rail', [-100.2, 110.1, -21.2], w.NORTH], ['its southern one', [-101, 110.1, -19.6], w.SOUTH], ['the rail at the stair\'s head', [-83.2, 110.1, -34.6], w.NORTH], ['the river\'s rail', [-88, 110.1, -15.6], w.EAST], ['its corner', [-88.6, 110.1, -13.6], .5]]) await w.leaps(what, at, turn, 104);
  }],
];
