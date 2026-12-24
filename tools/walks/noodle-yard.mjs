// The noodle makers' yard by keys: in from the floating market, between the curtains, past the pots and out to the carousel, and all of it back; in from the shadow players by both their ways; a hot bowl; the flour thieves.
export const save = 'after-mission-2', as = { level: 7, coins: 40 }, opens = ['noodle-yard'];
/** it is shut still: the ways through its neighbours' fences */
export const sets = [
  ['src/districts/floating-market/make.ts', '[[8, -108.6], [8, -95.8]]', '[[8, -108.6], [8, -103.8]], [[8, -99.6], [8, -95.8]]'],
  ['src/districts/shadow-yard/where.ts', '[[34.6, -91.4], [35.3, -89]], ', ''],
  ['src/districts/shadow-yard/where.ts', '[[38.7, -71.2], [35.4, -66.2]]', '[[38.7, -71.2], [38.2, -70.4]], [[36.4, -67.7], [35.4, -66.2]]'],
  ['src/districts/carousel-yard/where.ts', '[[47.6, -61.6], [54.8, -59.4]]', '[[47.6, -61.6], [50.2, -60.8]], [[53.4, -59.8], [54.8, -59.4]]'],
];
const Y = 64.03, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const go = async (w, what, way) => {
  for (const [i, [x, z, near = .5]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - Y) > .5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const IN = [[5.6, -101.7], [10.6, -103.2], [18, -106], [26.6, -107.6], [31.6, -102], [41.2, -101.5]], CURTAINS = [[42.4, -105.4, .35], [48.2, -105.4, .35], [54.3, -105.4, .4], [54, -101.6], [51.6, -101.2]], ON = [[52.05, -99.6, .4], [52, -96], [51.4, -93.7], [50.6, -91.4], [46.4, -88.8], [44.9, -84.6], [44.9, -78.4]], SOUTH = [[49.6, -76.4], [52, -70], [51.8, -63.6], [51.8, -58.4]];
export default [
  ['through', 200, async (w) => { if (!(await w.arrives('noodle-yard/stop'))) return; await w.put([5.6, Y, -101.7], Math.PI / 2, 2000); await go(w, 'in from the floating market', IN); await go(w, 'between the curtains', CURTAINS); await go(w, 'past the pots to the south', ON); await go(w, 'and back', [...ON].reverse()); await go(w, 'through the curtains again', [...CURTAINS].reverse()); await go(w, 'and out to the market', [...IN].reverse()); }],
  ['work', 120, async (w) => {
    await w.put([44.6, Y, -101.2], 0, 1500); const v = await w.until((q) => /work/i.test(q.use ?? ''), 6); w.check('there is work to be had', /work/i.test(v.use ?? ''), w.text(v)); if (!v.use) return; await w.key('KeyE'); await w.wait(900); w.check('he takes "While it is hot"', await w.press('While it is hot'), (await w.words(900)).slice(0, 200)); await w.wait(700);
    await w.put([51.8, Y, -101], 0, 1200); await go(w, 'to the pot', [[52.3, -98.6, .4]]); let n = await w.until((q) => /bowl/i.test(q.use ?? ''), 4); w.check('the bowl is there to take', /bowl/i.test(n.use ?? ''), w.text(n)); await w.key('KeyE'); await w.wait(400);
    await go(w, 'to the stall in time', [[50.6, -101.4], [31.6, -101.9], [26.6, -107], [18, -106], [14.4, -104.6]]); n = await w.until((q) => /bowl/i.test(q.use ?? ''), 4); w.check('he hands it over', /bowl/i.test(n.use ?? ''), w.text(n)); const had = n.coins; await w.key('KeyE'); await w.wait(1500); n = await w.is(); w.check('and it is paid', (n.coins ?? 0) > had, w.text(n));
  }],
  ['gang', 200, async (w) => {
    await heals(w); await w.put([44.6, Y, -101.2], 0, 1500); const v = await w.until((q) => q.use === 'Look for work', 6); w.check('the board has work', v.use === 'Look for work', w.text(v)); if (v.use === 'Look for work') { await w.key('KeyE'); await w.wait(900); w.check('he takes "No flour, no lunch"', await w.press('No flour, no lunch'), (await w.words(900)).slice(0, 200)); await w.wait(700); }
    await w.put([44.9, Y, -80.4], 0, 2000); await w.gang('noodle-yard.takers', [48.6, Y, -75.4], Math.PI / 2, { men: 3 });
  }],
  ['carousel', 60, async (w) => { await w.put([49.6, Y, -76.4], 0, 1500); await go(w, 'out to the carousel', SOUTH); await go(w, 'and in again', [...SOUTH].reverse()); }],
  // (last: the shadow players' gang comes after him, and a board has no work for a hunted man)
  ['neighbours', 90, async (w) => { await w.put([33, Y, -89.6], Math.PI / 2, 1500); await go(w, 'in from behind the play', [[36, -90.2, .4], [43.4, -90.15, .4], [46.4, -88.8]]); await go(w, 'and back', [[43.4, -90.15, .4], [36, -90.2, .4], [33, -89.4]]); await w.put([35, Y, -69], Math.PI / 2, 1500); await go(w, 'in from the second sheet', [[38.4, -69.6], [43.6, -71.5]]); await go(w, 'and back out', [[38.4, -69.6], [36.3, -69.1]]); }],
];
