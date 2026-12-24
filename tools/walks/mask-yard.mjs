// Red Door's mask yard by keys: from the ledge under Station Road's stair through the gap in its wall, past the shops and the benches and over the short bridge onto Red Door's terrace, down it to the
// southern gate and out onto the swallow walk, and all of it back; up both flights of the stage and down; the men who took it; the tea.
export const opens = ['mask-yard', 'swallow-walk'];
const Y = 192.05, STAGE = [125.7, 8.1], heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** the stage's own measures: along it to the south, and from its middle to the audience */ const on = (a, b) => [STAGE[0] + .528 * a + .849 * b, STAGE[1] + .849 * a - .528 * b];
const go = async (w, what, way, tall = 1.2) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - y) > tall) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${y}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const back = (way) => way.slice(0, -1).reverse();
const THROUGH = [[136, Y, -13.6], [135.8, Y, -8.6], [135.2, Y, -2], [134.9, Y, 2.4], [135.2, Y, 6.4], [133.4, Y, 11.4], [132.7, Y, 16], [133, Y, 21.6], [135.4, Y, 24.2]];
const stage = (e) => [[...on(e * 4.15, 5.4)], [...on(e * 4.15, .8)], [...on(0, .6)]].map(([x, z], i) => [x, i ? Y + 1.05 : Y, z, .6]);
export default [
  ['yard', 200, async (w) => {
    if (!(await w.arrives('red-door/stop'))) return; await w.put([137, Y, -15], 0, 3000); if (await go(w, 'from the ledge through the yard to the terrace', THROUGH)) await go(w, 'and back to the ledge', back(THROUGH));
  }],
  ['gate', 90, async (w) => { const way = [[184, Y, 77], [183.2, Y, 71.6], [180, Y, 68.2], [177.4, Y, 65.6]]; await w.put([183.6, Y, 80], Math.PI, 3000); if (await go(w, 'from the swallow walk in at the southern gate', way)) await go(w, 'and out again', back(way)); }],
  ['gang', 300, async (w) => {
    const at = [...on(0, 4.4)]; for (let i = 0; i < 2; i++) { await w.put([at[0], Y, at[1]], 122 * Math.PI / 180 + Math.PI, 2500); await w.until((q) => q.men, /* (back after 70 to 75 s, and 10 more while he looks at their places) */ 95, 'mask-yard.stage'); if (!(await w.gang('mask-yard.stage', [at[0], Y, at[1]], 122 * Math.PI / 180 + Math.PI, { pays: false }))) return; await w.wait(1500); }
    for (const e of [-1, 1]) if (await go(w, `up the stage's ${e < 0 ? 'northern' : 'southern'} steps`, stage(e), .6)) await go(w, 'and down them', back(stage(e)), .6);
  }],
  ['shop', 60, async (w) => { await w.put([135, Y, -4.4], Math.PI / 2, 3000); const v = await w.is(); w.check('the tea counter has something to sell', !!v.use, w.text(v)); }],
];
