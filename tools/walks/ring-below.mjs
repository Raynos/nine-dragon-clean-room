// The three turns under the White Wards, on foot and by keys: from the clinic's second street through the gate, 70 m down round the tower to the last bay, and all the way up again.
// Then both gangs, each for its contract, the bitter tea, what is hidden, the view, the sheets for the ward, and the page closed and opened again.
export const save = 'after-mission-6', as = { level: 14, coins: 600 }, opens = ['white-wards', 'ring-below'];
const R = Math.PI / 180, ID = 'ring-below';
/** in a bay: x up the street, z from the fronts to the hollow (src/districts/white-wards/where.ts) */
const at = (bay, x, z, up = 0) => { const a = (bay * 15 + 7.5) * R, r = 20.9 - z; return [Math.cos(a) * r - Math.sin(a) * x, 331.09 + (23 / 24) * (bay + 1) + up, -140 + Math.sin(a) * r + Math.cos(a) * x]; };
const face = (bay, turn) => (270 - bay * 15 - 7.5 + turn) * R, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key, to the level of one bay after the other */
const go = async (w, what, from, to, z = 2.6) => {
  const step = Math.sign(to - from); for (let bay = from; bay !== to + step; bay += step) { await heals(w); const [x, y, q] = at(bay, -1.6, z); await w.e.walk(x, q, .8, 12, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - q) > 1.5 || Math.abs(v.y - y) > 1.3 || v.hp <= 0) return w.check(`${what}: bay ${bay}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${q.toFixed(1)}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const says = async (w) => w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null));

export default [
  ['gate', 200, async (w) => { if (!(await w.arrives('white-wards/travel'))) return; await w.put(at(-6, -1.6, 2.6, .3), face(-6, -90), 2500); await go(w, 'down the clinic\'s second street, through the gate, to the first room of the laundries', -7, -26); await says(w); }],
  ['wash', 200, async (w) => { await go(w, 'past the laundries', -27, -44); await says(w); }],
  ['herbs', 200, async (w) => { await go(w, 'past the herb rooms', -45, -62); await says(w); }],
  ['hair', 220, async (w) => { await go(w, 'past the barbers to the last bay', -63, -88); await says(w); }],
  ['up', 300, async (w) => { await go(w, 'and all the way up again', -87, -14); await says(w); }],
  ['runners', 170, (w) => w.gang(`${ID}.runners`, at(-52, -1.4, 2.4), face(-52, -90))],
  ['store', 40, (w) => w.find(at(-54, -1.2, -4.2), face(-54, 180), 'case in the herb store')],
  ['razors', 190, (w) => w.gang(`${ID}.razors`, at(-76, -1.4, 2.4), face(-76, -90))],
  ['heads', 40, (w) => w.find(at(-77, 1.0, -3.8), face(-77, 180), 'box among the heads')],
  ['tea', 40, (w) => w.counter(at(-55, -.9, -1.0), face(-55, 180), 'herb counter')],
  ['others', 90, async (w) => { await w.find(at(-39, 1.4, -4.6), face(-39, 180), 'bundle behind the coppers'); await w.find(at(-48, 1.1, -3.8), face(-48, 180), 'bag under the trays'); await w.find(at(-84, 1.0, -3.6), face(-84, 180), 'bag in the lowest room'); }],
  ['view', 45, async (w) => { const was = await w.is(); await w.put(at(-58, -1.2, 3.8), face(-58, 0), 1000); let v = await w.until((q) => q.use, 4); if (!w.check('the view is offered', !!v.use, w.text(v))) return; await w.key('KeyE'); v = await w.until((q) => q.xp > was.xp || q.level > was.level, 25); w.check('the view is his', v.xp > was.xp || v.level > was.level, `xp ${was.xp} to ${v.xp}`); }],
  ['again', 200, async (w) => { await w.put(at(-50, -1.6, 2.6, .1), face(-50, -90), 2000); await w.again('beside the herb rooms'); await w.put(at(-84, -.6, -2.6, .1), face(-84, 0), 2000); await w.again('in the lowest room'); }],
];
