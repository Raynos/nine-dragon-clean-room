// Black Streets, for somebody of level 10 who has mission 6 behind him: the stop is on his map, he comes by it, reads what the trader has, beats the
// pipe strippers and is paid. He lights three windows by holding the key, the page is closed and opened again, and the next window is the fourth.
// Then the three hidden things, and leaps at the river's railings, at the locked gates of the stairwells and at both ends of the street.
export const save = 'after-mission-6', as = { level: 10, coins: 600 }, opens = ['black-streets'];
/** the street */ const Y = 18.05, D = 'black-streets';

/** he holds the key until the flame has caught, and the street says how many burn */
const lights = async (w, at, n) => {
  await w.put([at[0], Y, at[1]], w.EAST, 900); await w.p.keyboard.down('KeyE'); await w.wait(1700); await w.p.keyboard.up('KeyE'); await w.wait(500);
  const says = (await w.words(4000)).match(/\d+ of 40/g) ?? []; return w.check(`window ${n} burns`, says.includes(`${n} of 40`), says.join(', ') || 'no word of it');
};

export default [
  ['arrive', 150, async (w) => {
    if (!await w.arrives(`${D}/stop`)) return; const known = await w.p.evaluate((id) => window.one.mmo.city.stops.find((s) => s.id === id)?.found, `${D}/stop`); w.check('after mission 6 the stop is known', known === true, String(known));
  }],
  ['trader', 25, (w) => w.counter([-51.83, Y, 131.52], w.EAST, 'trader')],
  ['food', 25, (w) => w.counter([-53.75, Y, 122.66], -1.58, 'counter on the deck')],
  ['gang', 130, (w) => w.gang(`${D}.strippers`, [-53.98, Y, 101.81], w.NORTH, { men: 3 })],
  // (a dark window beside the board used to take its key)
  ['board', 25, async (w) => { await w.put([-56.31, Y, 136.13], -1.86, 1500); const v = await w.until((q) => q.use === 'Look for work', 6); return w.check('the board offers its work, not a lamp', v.use === 'Look for work', w.text(v)); }],
  ['windows', 110, async (w) => {
    await lights(w, [-51.95, 117.82], 1); await lights(w, [-49.08, 120.25], 2); await lights(w, [-48.72, 121.34], 3); await w.wait(4000);
    await w.again('among the homes'); await lights(w, [-48.66, 123.6], 4);
  }],
  ['finds', 60, async (w) => { for (const [what, x, z, facing] of [['satchel', -49.14, 114.32, 1.69], ['cane case', -58.09, 150.68, 1.18], ['iron chest', -56.32, 87.65, 1.9]]) await w.find([x, Y, z], facing, what); }],
  // (the back corner at the end of every bay: paving was drawn there and no floor lay under it)
  ['corners', 60, async (w) => {
    let held = true; for (const [i, [x, z]] of [[-56.15, 89.08], [-53.46, 96.85], [-50.97, 105.41], [-49.22, 114.53], [-49.96, 124.09], [-50.99, 133.66], [-53.73, 142.85], [-58.11, 151]].entries()) { await w.put([x, Y, z], 0, 1200); const v = await w.is(); held = w.check(`he stands at the end of bay ${i + 5}`, Math.abs(v.y - Y) < .3, w.text(v)) && held; }
    return held;
  }],
  ['leaps', 60, async (w) => {
    for (const [what, x, z, facing] of [['the first deck', -58.27, 94.61, -1.26], ['the landing at the eighth arch', -52.28, 108.14, -1.45], ['the railing of the eighth bay', -51.34, 112.76, -1.45], ['the second deck', -55.94, 130.91, -1.72], ['the landing at the twelfth arch', -57.74, 144.02, -1.96], ['the upper end', -56.2, 87, w.NORTH], ['the lower end', -60.6, 149.6, -0.4]]) await w.leaps(what, [x, Y, z], facing, 17.4);
  }],
];
