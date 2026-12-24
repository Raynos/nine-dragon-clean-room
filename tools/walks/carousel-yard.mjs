// The carousel yard by keys: from the shadow players and from the lantern makers, round the carousel both ways; once round on its deck, for the contract; the sweets; the beast thieves.
export const save = 'after-mission-2', as = { level: 7, coins: 40 }, opens = ['shadow-yard', 'carousel-yard'];
/** the two quarters are shut still: the ways through their fences, and what the city had painted on their earth */
export const sets = [
  ['src/districts/lantern-yard/where.ts', '[[9, -55.1], [9, -46.6]], [[11.2, -72.4], [9.1, -63]]', '[[9, -55.1], [9, -53]], [[9, -49], [9, -46.6]], [[11.2, -72.4], [10.6, -69.7]], [[9.8, -66.1], [9.1, -63]]'],
  ['src/districts/shadow-yard/where.ts', '[[20.5, -63.2], [24.4, -63.8]]', '[[20.5, -63.2], [21, -63.3]], [[23.9, -63.7], [24.4, -63.8]]'],
  ['src/districts/shadow-yard/card.ts', '  joins: [', '  unpainted: [box(3.4, 39.2, Y - .13, Y + 3.9, -96, -62.8)],\n  joins: ['],
  ['src/districts/carousel-yard/card.ts', '  joins: [', '  unpainted: [box(9, 55.2, Y - .13, Y + 3.9, -62.8, -40.2)],\n  joins: ['],
  ['src/districts/floating-market/make.ts', '[[3.4, -86.8], [3.4, -80.6]]', '[[3.4, -86.8], [3.4, -85.2]], [[3.4, -82], [3.4, -80.6]]'],
];
const Y = 64.03, C = { x: 30.4, z: -52.6 }, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const go = async (w, what, way) => {
  for (const [i, [x, z, near = .5]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - Y) > .5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const board = async (w, name) => {
  await w.put([24.6, Y, -55.4], Math.PI / 4, 1500); const v = await w.until((q) => /work/i.test(q.use ?? ''), 6); w.check('there is work to be had', /work/i.test(v.use ?? ''), w.text(v)); if (!v.use) return false; await w.key('KeyE'); await w.wait(900); const got = await w.press(name); w.check(`he takes "${name}"`, got, (await w.words(900)).slice(0, 200)); await w.wait(700); return got;
};
const stands = (w) => w.p.evaluate(() => { const r = window.one.game.rides.rides.find((q) => q.spec.id === 'carousel-yard'); return r ? { at: r.at, on: r.aboard } : null; });
const ROUND = [[22.4, -58], [24.6, -57], [30.4, -58.6], [36, -57.2], [38, -52.6], [36, -47], [30.4, -46], [24.6, -46.4], [21.2, -50], [22.4, -56], [22.4, -58]];
export default [
  ['round', 170, async (w) => {
    if (!(await w.arrives('carousel-yard/stop'))) return; await w.put([22.4, Y, -65.4], 0, 2000); await go(w, 'from the shadow players into the yard', [[22.4, -62.6], [22.4, -58]]); await go(w, 'round the carousel', ROUND); await go(w, 'and the other way round', [...ROUND].reverse()); await go(w, 'and out again', [[22.4, -62.6], [22.4, -65.4]]);
    await w.put([7.4, Y, -51], Math.PI / 2, 1500); await go(w, 'from the lantern makers into the yard', [[10.4, -51], [18, -51.4]]); await go(w, 'and out again', [[10.4, -51], [7.4, -51]]);
  }],
  ['ride', 150, async (w) => {
    if (!(await board(w, 'Once round'))) return; await w.put([C.x, Y, C.z + 7], Math.PI, 1200); let s = null; for (let i = 0; i < 140; i++) { s = await stands(w); if (s?.at === 0) break; await w.wait(500); } w.check('the carousel stands and waits for the bell', s?.at === 0, JSON.stringify(s));
    await w.e.walk(C.x, C.z + 2.75, .3, 6, { flat: true }); let v = await w.until((q) => /get on/i.test(q.use ?? ''), 4); s = await stands(w); w.check('he stands on the deck', s?.on !== null && v.y > Y + .15, w.text(v)); w.check('it offers "Get on"', /get on/i.test(v.use ?? ''), w.text(v)); const had = v.coins; await w.key('KeyE');
    let far = 0; for (let i = 0; i < 80; i++) { await w.wait(500); v = await w.is(); far = Math.max(far, Math.hypot(v.x - C.x, v.z - C.z - 2.75)); if ((v.coins ?? 0) > had) break; } w.check('it carries him right round', far > 5, `${far.toFixed(1)} m off at most`); w.check('and that is paid', (v.coins ?? 0) > had, w.text(v));
  }],
  ['work', 100, async (w) => {
    if (!(await board(w, 'Something for the goose'))) return; await w.put([42, Y, -57.6], Math.PI / 2, 1200); await go(w, 'to the sweets', [[43.8, -58.4, .4]]); let n = await w.until((q) => /sweets/i.test(q.use ?? ''), 4); w.check('the sweets are there to take', /sweets/i.test(n.use ?? ''), w.text(n)); await w.key('KeyE'); await w.wait(500);
    await go(w, 'to the keeper', [[37.4, -57], [30.4, -58.6], [24.6, -57], [21.2, -52.6], [21.4, -50.6, .4]]); n = await w.until((q) => /sweets/i.test(q.use ?? ''), 4); w.check('she takes them', /sweets/i.test(n.use ?? ''), w.text(n)); const had = n.coins; await w.key('KeyE'); await w.wait(1500); n = await w.is(); w.check('and it is paid', (n.coins ?? 0) > had, w.text(n));
  }],
  ['gang', 200, async (w) => { await heals(w); await board(w, 'Nobody steals a tiger'); await w.put([40.8, Y, -52.6], Math.PI / 2, 2000); await w.gang('carousel-yard.thieves', [46.4, Y, -50.4], Math.PI / 2, { men: 3 }); }],
];
