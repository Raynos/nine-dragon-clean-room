// The lantern makers' yards by keys: from the floating market through the fence, once round the house through every colour and through the great lantern, and back; past it on both sides; the gang under
// the tower; and the paste that dries.
export const save = 'after-mission-2', as = { level: 7, coins: 40 };
const Y = 64.03, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const go = async (w, what, way) => {
  for (const [i, [x, z, near = .5]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - Y) > .5) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const IN = [[-2.8, -78], [-2.8, -74], [-2.8, -67]], ROUND = [[-2.8, -67], [-9.4, -65.8], [-12.5, -58.4], [-12.5, -47.6], [-9.2, -48.4], [-6, -51.4], [3.4, -54.8], [4.6, -60], [4.4, -65], [-1, -66.6]];
export default [
  ['round', 150, async (w) => { if (!(await w.arrives('lantern-yard/stop'))) return; await w.put([-2.8, Y, -78], 0, 2000); await go(w, 'from the floating market into the yards', IN); await go(w, 'once round the house and through the great lantern', ROUND); await go(w, 'and the other way round', [...ROUND].reverse()); await go(w, 'and out again', [...IN].reverse()); }],
  ['beside', 60, async (w) => { for (const [side, x] of [['west', -15.7], ['east', -9.3]]) { await w.put([x, Y, -48.6], 0, 1500); await go(w, `past the great lantern in the ${side}`, [[x, -53], [x, -58]]); } }],
  ['work', 120, async (w) => {
    await w.put([-5.2, Y, -70.6], -Math.PI / 2, 1500); const v = await w.until((q) => /work/i.test(q.use ?? ''), 6); w.check('there is work to be had', /work/i.test(v.use ?? ''), w.text(v)); if (!v.use) return; await w.key('KeyE'); await w.wait(900); w.check('he takes "It is drying"', await w.press('It is drying'), (await w.words(900)).slice(0, 200)); await w.wait(700);
    await w.put([-9, Y, -66], -Math.PI / 2, 1200); await go(w, 'to the lantern maker', [[-10.9, -65.3, .4]]); let n = await w.until((q) => /paste/i.test(q.use ?? ''), 4); w.check('the paste is there to take', /paste/i.test(n.use ?? ''), w.text(n)); await w.key('KeyE'); await w.wait(500);
    await go(w, 'to the great lantern', [[-13.6, -65.6], [-17.6, -62], [-16, -58], [-15.8, -53]]); n = await w.until((q) => /paste/i.test(q.use ?? ''), 4); w.check('he takes the paste', /paste/i.test(n.use ?? ''), w.text(n)); const had = n.coins; await w.key('KeyE'); await w.wait(1500); n = await w.is(); w.check('and it is paid', (n.coins ?? 0) > had, w.text(n));
  }],
  ['gang', 200, async (w) => {
    await heals(w); await w.put([-5.2, Y, -70.6], -Math.PI / 2, 1500); const v = await w.until((q) => q.use === 'Look for work', 6); w.check('the board has work', v.use === 'Look for work', w.text(v)); if (v.use === 'Look for work') { await w.key('KeyE'); await w.wait(900); w.check('he takes "Six months of paper"', await w.press('Six months of paper'), (await w.words(900)).slice(0, 200)); await w.wait(700); }
    await w.put([-12.5, Y, -48.6], Math.PI / 2, 2000); await w.gang('lantern-yard.cutters', [-8.4, Y, -50.6], Math.PI / 2, { men: 3 });
  }],
];
