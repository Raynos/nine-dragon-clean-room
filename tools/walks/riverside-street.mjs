// Lady Sung's street, for somebody of level 8: from Riverside's yard up the public stair, 46 m, through her gate, past the houses to the rail and the red door, and down
// again, all by keys. Then he tries to get over what stands at its edge, and the page is closed and opened again up there. No picture is drawn.
export const save = 'after-mission-6', as = { level: 8, coins: 600 }, opens = ['riverside-street'];
const spot = (w, name) => w.p.evaluate((id) => { const m = window.one.game.marks[`riverside-street/${id}`]; return [[m.at.x, m.at.y, m.at.z], m.facing]; }, name);
/** he goes there by the floors the men use: every corner of their way, one after the other */
async function goes(w, what, to, secs, off = 1.3) {
  const a = await w.is(), way = await w.p.evaluate(([f, t]) => window.one.game.fight.nav.path({ x: f[0], y: f[1], z: f[2] }, { x: t[0], y: t[1], z: t[2] }, 2000000)?.map((q) => [q.x, q.y, q.z]) ?? null, [[a.x, a.y, a.z], to]);
  if (!w.check(`${what}: there is a way`, !!way, w.text(a))) return false; const until = w.left() - secs; let i = 0;
  for (; i < way.length && w.left() > until; i++) { const [x, , z] = way[i], r = await w.e.walk(x, z, 0.6, 8, { flat: true }); if (r.d > 1.6) { w.say(`   stuck before ${way[i].map((n) => n.toFixed(1))}`, w.text(await w.is())); break; } }
  const v = await w.is(); return w.check(what, Math.hypot(v.x - to[0], v.z - to[2]) < off && Math.abs(v.y - to[1]) < 0.5, `corner ${i} of ${way.length}, ${w.text(v)}`);
}
export default [
  ['up', 170, async (w) => {
    await w.open(); await w.put([-73.4, 64.1, -50], 0, 1500); const [below] = await spot(w, 'below'), [gate] = await spot(w, 'gate'), [table] = await spot(w, 'tables');
    if (await goes(w, 'along the lane to the foot of the stair', below, 25)) if (await goes(w, 'up all of the stair, through the gate', gate, 100)) await goes(w, 'and to the tables', table, 25);
  }],
  ['street', 100, async (w) => {
    const [a, f] = await spot(w, 'street'); await w.put(a, f, 1200); for (const n of ['house', 'tables', 'rail', 'gate', 'street']) { const [p] = await spot(w, n); await goes(w, `to its spot "${n}"`, p, 20); }
    const v = await w.is(); await w.wait(4000); const q = await w.is(); w.check('nobody sets him back there', Math.hypot(v.x - q.x, v.z - q.z) < 0.5 && Math.abs(v.y - q.y) < 0.3, w.text(q));
  }],
  ['down', 170, async (w) => {
    const [gate, f] = await spot(w, 'gate'), [below] = await spot(w, 'below'); await w.put(gate, f, 1200); if (await goes(w, 'down all of the stair', below, 110)) await goes(w, 'and back to the yard', [-73.4, 64, -50], 25);
  }],
  ['edges', 60, async (w) => { const [p, f] = await spot(w, 'rail'); await w.leaps('the rail over the river', [p[0], p[1], p[2]], f, 58); await w.wait(6000); const v = await w.is(); w.check('and he is on open ground again', v.hp > 0 && ((v.y > 109 && v.z < -10) || (v.y > 59 && v.y < 69)), w.text(v)); }],
  ['again', 60, async (w) => { const [p, f] = await spot(w, 'tables'); await w.put(p, f, 1500); await w.wait(2500); await w.again('on her street'); }],
];
