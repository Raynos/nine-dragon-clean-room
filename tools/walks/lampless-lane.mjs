// The ground for a side story: the lowest storey under Sparrow Town's street. Does the floor hold a body from end to end, and does he get down there on foot by the
// city's stairwell, from its head behind Sparrow Town's north gate, and up again? By keys, along the way-finder's corners. No picture is drawn.
export const save = 'after-mission-6', as = { level: 12, coins: 100 }, opens = ['sparrow-town', 'lampless-lane'];
/** the lane's own frame: s along it, q out from the homes' wall to the open side */
const Y = 64.05, W = (s, q, y = Y) => [190.95 + 0.0337 * s - 0.9994 * q, y, 189 + 0.9994 * s + 0.0337 * q], STOP = 'sparrow-town/stop', /** the landing behind that gate */ HEAD = [190.3, 104.1, 183];
const path = (w, to) => w.p.evaluate((b) => { const g = window.one.game, h = g.hero.pos, p = g.fight.nav.path({ ...h }, { x: b[0], y: b[1], z: b[2] }, 400_000); return p && p.map((q) => [q.x, q.y, q.z, !!q.drop]); }, to);
/** he goes along the corners; says where he sticks */
const follows = async (w, what, to) => {
  const way = await path(w, to); if (!w.check(`${what}: there is a way`, !!way, way ? `${way.length} corners, ${way.filter((q) => q[3]).length} of them down an edge` : 'none')) return false; const all = await w.is();
  for (const [i, [x, y, z]] of way.entries()) { const r = await w.e.walk(x, z, 0.6, 9, { flat: true }), v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.3 || Math.abs(v.y - y) > 1.6 || v.hp <= 0) return w.check(`${what}: corner ${i} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${z.toFixed(1)}, y ${y.toFixed(1)}; is ${w.text(v)}; ${r?.d?.toFixed?.(1)} m off`); }
  const v = await w.is(); return w.check(`${what}: he is there`, Math.abs(v.y - to[1]) < 1, `${w.text(all)} to ${w.text(v)}`);
};

export default [
  ['arrive', 150, (w) => w.arrives(STOP)],
  ['down', 170, async (w) => { await w.put(HEAD, w.SOUTH, 1500); await follows(w, 'down to the lane', W(3, 0)); }],
  ['floor', 150, async (w) => {
    for (const q of [0, -0.9, 0.8]) { await w.put(W(1, q, Y + 0.1), w.SOUTH, 900); let low = Infinity; for (let s = 5; s <= 37; s += 4) { const [x, , z] = W(s, q); await w.e.walk(x, z, 0.6, 5, { flat: true }); const v = await w.is(); low = Math.min(low, v.y); if (v.y < 63) break; } const v = await w.is(), [x, , z] = W(37, q); w.check(`the floor holds at q ${q}, from s 1 to 37`, low > 63.8 && Math.hypot(v.x - x, v.z - z) < 1.5, `${w.text(v)}, lowest ${low.toFixed(2)}`); }
  }],
  ['up', 170, async (w) => { await w.put(W(3, 0, Y + 0.1), w.NORTH, 900); await follows(w, 'up to the landing', HEAD); }],
];
