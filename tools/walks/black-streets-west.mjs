// The west bank of the Black Streets, by keys: from the district's stop over the bridge, up to the first deck and its gang, down by the stairwell to the hall and the last wall, and back over
// the river; the trader; the crate that came by boat; up the pipes to what lies there; and leaps at the rails.
export const save = 'after-mission-6', as = { level: 11, coins: 600 }, opens = ['black-streets', 'black-streets-west'];
const Y = 18.05, UP = 26, RATS = 'black-streets-west.rats';
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x: +x.toFixed(1), y: +y.toFixed(2), z: +z.toFixed(1) }; });
async function goes(w, what, way) {
  for (const [x, z] of way) { await w.e.walk(x, z, .8, 16, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 2 || Math.abs(q.y - Y) > .6) { w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const use = async (w, what) => { const v = await w.until((q) => q.use, 6); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
export default [
  ['there and back', 300, async (w) => {
    if (!(await w.arrives('black-streets/stop'))) return; await w.put([-53.4, Y, 121.5], w.WEST, 2500);
    await goes(w, 'over the bridge', [[-55.6, 119.5], [-61, 119.5], [-67, 119.5]]);
    await goes(w, 'up to the market', [[-68.8, 113.2], [-70.2, 106.3], [-71.9, 101.1]]);
    await goes(w, 'and back, by the stairwell to the hall and the last wall', [[-70.2, 106.3], [-68.8, 113.2], [-68.8, 120.3], [-70.6, 127.4], [-72.2, 129.3], [-73, 131.2], [-74.2, 135], [-76.6, 138.5], [-77.6, 143], [-79.5, 146.4], [-81.7, 150.9], [-81.9, 153.9]]);
    await goes(w, 'and home over the river', [[-79.5, 146.4], [-77.6, 143], [-76.6, 138.5], [-74.2, 135], [-73, 131.2], [-72.2, 129.3], [-70.6, 127.4], [-68.8, 120.3], [-61, 119.5], [-55.6, 119.5]]);
  }],
  ['gang', 240, async (w) => { if (!(await w.gang(RATS, [-71.9, Y, 101.1], w.NORTH, { pays: false }))) return; w.check('the wharf rats are beaten', true, w.text(await w.is())); }],
  ['crate', 120, async (w) => {
    await w.put([-68.5, Y, 111.2], w.EAST, 1500); await w.e.walk(-67.4, 112.6, .5, 8, { flat: true }); await use(w, 'the crate is to be had'); await goes(w, 'with it to the hall', [[-68.8, 114], [-68.8, 120.3], [-70.6, 127.4], [-72.2, 129.3], [-73, 131.2], [-74.2, 135], [-76.6, 138.5], [-77.6, 143], [-79.4, 147.2]]); await use(w, 'and he takes it');
  }],
  ['pipes', 90, async (w) => {
    await w.put([-73.6, Y, 95.4], 0, 1500); const end = Date.now() + 60000, tops = await w.p.evaluate(() => 0), way = [[-74.9, 96.3], [-74.4, 97.8], [-74.9, 96.3], [-74.4, 97.8], [-75.6, 98.6]]; let k = 0, q = await here(w);
    while (Date.now() < end && q.y < UP - .3 && k < way.length + 6) { const [x, z] = way[Math.min(k, way.length - 1)]; await w.e.walk(x, z, .4, 3, { flat: true }); await w.key('Space'); await w.wait(700); const n = await here(w); w.say(`   step ${k}: ${JSON.stringify(n)}`); k++; q = n; }
    w.check('up the pipes to the street above', q.y > UP - .3, JSON.stringify(q) + tops);
  }],
  ['leaps', 60, async (w) => { for (const [what, x, z, facing] of [['the first deck', -69.6, 101.8, w.EAST], ['beside the bridge', -65.8, 115.6, w.EAST], ['the bridge', -61, 119.5, w.NORTH], ['the hall', -73.6, 149, w.EAST]]) await w.leaps(what, [x, Y, z], facing, 17.4); }],
];
