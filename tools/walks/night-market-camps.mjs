// The Night Market's three gangs by keys, for whoever has the second mission behind him: each one's contract from the bills on the pillar, on foot to the place from the lane before it, all three
// men beaten, the contract paid. (That nobody new meets them is in tests/districts/night-market-camps.test.ts.)
export const save = 'after-mission-2', as = { level: 5, coins: 40 };
const Y = 226.05, E = Math.PI / 2, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const GANGS = [
  ['water-post', 'A cut of the water', [[-23.6, 104], [-22.8, 108.4]], [-22.6, 109.4], 0],
  ['lock-up', 'The man with the ladder', [[16.6, 129.6], [20.6, 130.2]], [23, 130.6], 0.6],
  ['company-gate', 'Not on the list', [[-31, 71], [-35.4, 70.6]], [-37.6, 70.4], -E],
];
export default [
  ['open', 60, (w) => w.arrives('night-market/stop')],
  ...GANGS.map(([id, work, way, at, facing]) => [id, 260, async (w) => {
    await heals(w); await w.put([-0.3, Y, 94], E, 1500); const v = await w.until((q) => q.use === 'Look for work', 6); w.check('the bills have work', v.use === 'Look for work', w.text(v));
    if (v.use === 'Look for work') { await w.key('KeyE'); await w.wait(900); const is = await w.press(work); await w.wait(700); w.check(`he takes "${work}"`, is, (await w.words(900)).slice(0, 200)); }
    await w.put([way[0][0], Y, way[0][1]], facing, 2000); const [, [x, z]] = way; await w.e.walk(x, z, 1, 10, { flat: true }); const n = await w.is(); if (!w.check('he comes to it on foot', Math.hypot(n.x - x, n.z - z) < 2.5, w.text(n))) return;
    await w.gang(`night-market.${id}`, [at[0], Y, at[1]], facing, { men: 3 });
  }]),
];
