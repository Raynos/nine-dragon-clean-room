// The shadow players' yards by keys: from the floating market to the play, once round the house and past the second sheet both ways, out to the lantern makers and back; his own shadow on the sheet; the oil; the coin takers.
export const save = 'after-mission-2', as = { level: 7, coins: 40 }, opens = ['shadow-yard', 'carousel-yard'];
/** the two quarters are shut still: the ways through their fences, and what the city had painted on their earth */
export const sets = [
  ['src/districts/lantern-yard/where.ts', '[[9, -55.1], [9, -46.6]], [[11.2, -72.4], [9.1, -63]]', '[[9, -55.1], [9, -53]], [[9, -49], [9, -46.6]], [[11.2, -72.4], [10.6, -69.7]], [[9.8, -66.1], [9.1, -63]]'],
  ['src/districts/shadow-yard/where.ts', '[[20.5, -63.2], [24.4, -63.8]]', '[[20.5, -63.2], [21, -63.3]], [[23.9, -63.7], [24.4, -63.8]]'],
  ['src/districts/shadow-yard/card.ts', '  joins: [', '  unpainted: [box(3.4, 39.2, Y - .13, Y + 3.9, -96, -62.8)],\n  joins: ['],
  ['src/districts/carousel-yard/card.ts', '  joins: [', '  unpainted: [box(9, 55.2, Y - .13, Y + 3.9, -62.8, -40.2)],\n  joins: ['],
  ['src/districts/floating-market/make.ts', '[[3.4, -86.8], [3.4, -80.6]]', '[[3.4, -86.8], [3.4, -85.2]], [[3.4, -82], [3.4, -80.6]]'],
];
const Y = 64.03, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const go = async (w, what, way) => {
  for (const [i, [x, z, near = .5]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - Y) > .5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const IN = [[1.8, -83.6], [5.4, -83.7], [10.4, -84.6]], ROUND = [[10.4, -84.6], [13, -90], [19.7, -90.3], [25.6, -88], [26.4, -82.6], [26.6, -78], [26.3, -73.6], [26.2, -69.8], [20, -69], [12.6, -68], [12.8, -73.6], [12.9, -78], [12.6, -82.6], [10.4, -84.6]], OUT = [[12.6, -68], [10.2, -67.9], [7.4, -67.6]];
export default [
  ['round', 170, async (w) => { if (!(await w.arrives('shadow-yard/stop'))) return; await w.put([1.8, Y, -83.6], Math.PI / 2, 2000); await go(w, 'from the floating market to the play', IN); await go(w, 'once round the house', ROUND); await go(w, 'and the other way round', [...ROUND].reverse()); await go(w, 'and out again', [...IN].reverse()); }],
  ['lanterns', 60, async (w) => { await w.put([12.6, Y, -68], -Math.PI / 2, 1500); await go(w, 'out to the lantern makers', OUT); await go(w, 'and back in', [...OUT].reverse()); }],
  ['shadow', 40, async (w) => {
    const seen = () => w.p.evaluate(() => { let n = 0; window.one.game.him.group.traverse((o) => { if (o.name === 'his shadow') n++; }); return n; });
    await w.put([19.7, Y, -67.8], Math.PI, 1500); w.check('before the lamp he has a shadow', (await seen()) > 0, `${await seen()} pieces`); await w.put([19.7, Y, -90], 0, 1500); w.check('and on the other side none', (await seen()) === 0, `${await seen()} pieces`);
  }],
  ['work', 120, async (w) => {
    await w.put([9.9, Y, -84.5], Math.PI * 1.25, 1500); const v = await w.until((q) => /work/i.test(q.use ?? ''), 6); w.check('there is work to be had', /work/i.test(v.use ?? ''), w.text(v)); if (!v.use) return; await w.key('KeyE'); await w.wait(900); w.check('he takes "It is getting dark"', await w.press('It is getting dark'), (await w.words(900)).slice(0, 200)); await w.wait(700);
    await w.put([32, Y, -68.7], Math.PI / 2, 1200); await go(w, 'to the oil', [[34, -68.7, .4]]); let n = await w.until((q) => /oil/i.test(q.use ?? ''), 4); w.check('the oil is there to take', /oil/i.test(n.use ?? ''), w.text(n)); await w.key('KeyE'); await w.wait(500);
    await go(w, 'to the lamp', [[26, -68.6], [22.2, -65.6]]); n = await w.until((q) => /lamp/i.test(q.use ?? ''), 4); w.check('he fills the lamp', /lamp/i.test(n.use ?? ''), w.text(n)); const had = n.coins; await w.key('KeyE'); await w.wait(1500); n = await w.is(); w.check('and it is paid', (n.coins ?? 0) > had, w.text(n));
  }],
  ['gang', 200, async (w) => {
    await heals(w); await w.put([9.9, Y, -84.5], Math.PI * 1.25, 1500); const v = await w.until((q) => q.use === 'Look for work', 6); w.check('the board has work', v.use === 'Look for work', w.text(v)); if (v.use === 'Look for work') { await w.key('KeyE'); await w.wait(900); w.check('he takes "Nobody pays for a shadow"', await w.press('Nobody pays for a shadow'), (await w.words(900)).slice(0, 200)); await w.wait(700); }
    await w.put([24.4, Y, -88.2], Math.PI / 2, 2000); await w.gang('shadow-yard.takers', [28.6, Y, -86.4], Math.PI / 2, { men: 3 });
  }],
];
