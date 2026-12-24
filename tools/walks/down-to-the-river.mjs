// As a stranger goes, on foot from the first square down to the river and never set anywhere: down the street of keys to the sea and back, by the stair into the Night Market, by the hanging stair into the
// Dyers' Hall, by the lift down the gorge to the quay, out along the low road to the net and back, up the river bank to its fall and back, along the low road to the painters, over the chess board and up to
// the carousel. Gangs on the way are fought. Each part begins where the last one ended; if that failed he is put there, and it says so.
export const save = 'after-mission-6', as = { level: 12, coins: 200 };
const TOP = 250.1, MARKET = 226.05, DYERS = 211, LOW = 64.03;
async function goes(w, what, way, y0) {
  const [[sx, sz, sy = y0]] = way, at = await w.is(); if (Math.hypot(at.x - sx, at.z - sz) > 9 || Math.abs(at.y - sy) > 3) { w.check(`${what}: he comes from the part before`, false, w.text(at)); await w.put([sx, sy + .1, sz], 0, 2500); }
  let y = y0, fights = 0; for (const [i, [x, z, to]] of way.entries()) {
    y = to === undefined ? y : to; await w.e.walk(x, z, .8, 24, { flat: true }); for (let k = 0; k < 4 && (await w.e.see())?.men.length; k++) { fights++; const r = await w.e.fight(70); if (r.down) { w.say('   beaten on the way', JSON.stringify({ x, z })); break; } await w.e.walk(x, z, .8, 24, { flat: true }); }
    const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.8 || (y !== null && Math.abs(v.y - y) > 1.3) || v.hp <= 0) return w.check(what, false, `corner ${i + 1} of ${way.length}, meant ${x}, ${y ?? 'on the stair'}, ${z}; ${w.text(v)}`);
  }
  return w.check(what, true, `${fights} fights; ${w.text(await w.is())}`);
}
const FLIGHT = [[12.6, 90.6], [19.2, 90.6], [19.2, 87.4], [12.6, 87.4]].map((q) => [...q, null]);
const GATE = [[-11.55, 100.4], [-11.55, 126.8], [-11.5, 143], [1, 149.5], [1, 164], [4.9, 171.5], [4.9, 178], [4.8, 191], [1, 196], [1, 212], [-2.8, 229.5], [-2.8, 238], [-.8, 245]];
const EAST = [[-48.6, 88], [-44.6, 87.9], [-41.4, 87.8], [-30, 89], [-18, 89], [-6, 89], [6, 88.8], [12.6, 88.4], [14.4, 82], [20, 80.8], [31, 82.4], [44, 82.8], [56, 83.4]];
const BANK = [[-48.6, 88], [-51.4, 78.5], [-51.7, 71], [-52.6, 63], [-53.4, 54], [-55, 47], [-55.2, 40.4], [-51, 35], [-49.2, 28], [-49.8, 19], [-50.4, 8], [-49.9, -4], [-50.4, -15], [-54.2, -21], [-55.4, -28], [-53.6, -32.2], [-52, -33.3], [-51.6, -43], [-50.2, -47.6], [-46.9, -56], [-43.8, -64]];
const WEST = [[-55, 50.6], [-46, 50.6], [-40, 49], [-31, 49.4], [-22, 53], [-12, 57.6], [2, 59.4], [16, 58.6], [28, 56.4], [40, 54.6], [54, 54], [66, 54], [69.4, 58.6], [73, 60.6], [79, 59.6], [86, 57.2], [95.4, 56], [98.6, 50], [103, 48], [112, 48], [123, 48.4], [125.4, 42.1]];
const YARDS = [[125.4, 42.1], [119.6, 38.6], [113.6, 33], [109, 31], [105, 25.6], [100.4, 20], [92, 17], [88.6, 15], [87.2, 9], [87, 1.4], [86.2, -5], [86, -11], [84.6, -15.4], [78, -14.6], [71.5, -15.4], [62.6, -17], [62.6, -24.6], [62.8, -30], [64.2, -36.4], [64.4, -44], [58.4, -46.6], [54.8, -46.3], [50.6, -46.9], [44, -49.4], [38, -52.6]];
export default [
  ['keys', 300, async (w) => { if (!(await w.arrives('dragon-gate/stop'))) return; await w.put([-4, TOP, 90], w.SOUTH, 1500); await goes(w, 'from the square through the gate, under the keys and down to the sea', [[-4, 97.4], ...GATE], TOP); await goes(w, 'and back to the square', [...[...GATE].reverse(), [-4, 97.4]], TOP); }],
  ['market', 240, async (w) => {
    await goes(w, 'down the stair into the Night Market', [[-4, 92], [3, 90.7], [9.5, 90.7], ...FLIGHT, ...FLIGHT, ...FLIGHT, ...FLIGHT.slice(0, 3), [12.8, 87.4, MARKET]], TOP);
    await goes(w, 'through its hall, over the great floor and down the hanging stair', [[12.8, 87.4], [8, 88.6], [1, 88.4], [-6, 88.4], [-15, 92], [-15, 99.4], [1, 106.6], [13, 105.6], [21, 103.8], [23.5, 97], [28, 98.7], [34.3, 98.7], [34.3, 126.6, DYERS], [30, 127.1]], MARKET);
  }],
  ['lift', 260, async (w) => {
    if (!(await goes(w, 'through the Dyers\' Hall to the lift', [[30, 127.1], [13, 126.4], [-10.4, 126], [-20.8, 123], [-22, 110], [-28, 108.8], [-30.8, 108.7]], DYERS))) return; await w.wait(12_000); if (!(await goes(w, 'into its cage', [[-33.5, 108.7]], DYERS))) return;
    const v = await w.until((q) => Math.abs(q.y - LOW) < .3, 60); await w.wait(1500); w.check('down the gorge to the quay', Math.abs(v.y - LOW) < .4, w.text(v)); await goes(w, 'and out to the river bank', [[-37.2, 108.7], [-37.4, 107.4], [-39.4, 105.5], [-41.8, 105.5], [-43.6, 104.4], [-45.7, 98], [-48.6, 88]], LOW);
  }],
  ['net', 300, async (w) => { await goes(w, 'along the low road between the found things and under the net', EAST, LOW); await goes(w, 'and back to the bank', [...EAST].reverse(), LOW); }],
  ['river', 300, async (w) => { await goes(w, 'up the river bank to its northern end', BANK, LOW); await goes(w, 'and back to the low road\'s gate', [...[...BANK].reverse().slice(0, 16), [-55, 50.6]], LOW); }],
  ['board', 420, async (w) => { await goes(w, 'along the low road to the foot of Red Door\'s stair', WEST, LOW); await goes(w, 'past the painters, over the chess board and up the lane to the carousel', YARDS, LOW); }],
];
