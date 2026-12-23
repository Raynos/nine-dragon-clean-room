// Night Market, for somebody new: down the stair from the square by keys, through the hall between its people, round both fruit counters, up again.
// In the hall the page is closed and opened again. Then a bowl at the noodle counter and at the tea cart, and the trader.
/** the square, and the hall's floor */ const UP = 250.05, DOWN = 226.05;
const FLIGHTS = [[12.6, 90.6], [19.2, 90.6], [19.2, 87.4], [12.6, 87.4]];
/** he goes there on his own feet, one corner after the other; false at the first he does not reach */
const goes = async (w, what, way, ends) => {
  for (const [x, z] of way) { await w.e.walk(x, z, .5, 9); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > .9) return w.check(what, false, `on his way to ${x}, ${z}: ${w.text(v)}`); }
  const v = await w.is(); return w.check(what, v.hp > 0 && (ends === undefined || Math.abs(v.y - ends) < .4), w.text(v));
};

export default [
  ['down', 170, async (w) => { await w.open(); await goes(w, 'from the square down into the hall', [[3, 90.7], [9.5, 90.7], ...FLIGHTS, ...FLIGHTS, ...FLIGHTS, ...FLIGHTS.slice(0, 3), [12.8, 87.4]], DOWN); }],
  ['aisle', 60, async (w) => { await w.put([7.5, DOWN, 88.6], w.WEST); await goes(w, 'through the whole aisle and back', [[1, 88.4], [-6, 88.4], [1, 88.4], [8, 88.6]], DOWN); }],
  ['counters', 60, async (w) => { await w.put([7.5, DOWN, 89.4], w.WEST); await goes(w, 'round the fruit counters to the shops', [[1.45, 89.8], [1.45, 92.6], [5.6, 93.3], [1.45, 92.6], [1.45, 89.4]], DOWN); }],
  ['again', 100, async (w) => { await w.put([1, DOWN, 88.4], w.WEST, 1500); await w.again('in the hall'); }],
  ['noodles', 25, (w) => w.counter([5.8, DOWN, 93.6], w.SOUTH, 'noodle counter')],
  ['tea', 25, (w) => w.counter([1.9, DOWN, 95.4], w.SOUTH, 'tea cart')],
  ['trader', 25, (w) => w.counter([-7, DOWN, 90.15], w.SOUTH, 'trader')],
  // (beyond the closed ends of the passages the city has solid things that nobody sees)
  ['ends', 60, async (w) => {
    for (const [what, x, z, to] of [['west', -16.5, 89, -27], ['south-west', -15, 99.4, -27], ['south-east', 16, 99, 28], ['behind the stair', 18.6, 89, 28]]) {
      await w.put([x, DOWN, z], to < 0 ? w.WEST : w.EAST, 600); await w.e.walk(to, z, .5, 5); const v = await w.is(); w.check(`the end of the passage ${what} holds him`, v.x > -21.3 && v.x < 22 && Math.abs(v.y - DOWN) < .4, w.text(v));
    }
  }],
  ['up', 90, async (w) => { await w.put([8, DOWN, 88.6], w.EAST); await goes(w, 'from the hall up to the square', [[12.8, 87.4], ...[...FLIGHTS.slice(0, 3)].reverse(), ...[...FLIGHTS].reverse(), ...[...FLIGHTS].reverse(), ...[...FLIGHTS].reverse(), [9.5, 90.7], [3, 90.7]], UP); }],
];
