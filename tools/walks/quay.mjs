// From the Black Streets to the First Station's hall on foot, for somebody of level 10: past the sign with the bowl, down the stair at the fourth arch, along the quay from
// lantern to lantern, through the rock and in at the warm wall; and the same way back, all by keys. Then he jumps off the quay into the river and has to get out again by
// himself, and the page is closed and opened again on the quay. No picture is drawn.
export const save = 'after-mission-6', as = { level: 10, coins: 600 };
const STREET = [-58.6, 18.05, 88.6], LANDING = [-65.7, 18.05, 77.4], QUAY = [-65.6, 12.75, 66], MOUTH = [-68.2, 12.75, 42], HALL = [-58, 7.25, 3.5], TABLES = [-67.5, 7.25, -7.6];
/** he goes there by the floors the men use: every corner of their way, one after the other */
async function goes(w, what, to, secs, off = 1.3) {
  const a = await w.is(), way = await w.p.evaluate(([f, t]) => window.one.game.fight.nav.path({ x: f[0], y: f[1], z: f[2] }, { x: t[0], y: t[1], z: t[2] }, 2000000)?.map((q) => [q.x, q.y, q.z]) ?? null, [[a.x, a.y, a.z], to]);
  if (!w.check(`${what}: there is a way`, !!way, w.text(a))) return false; const until = w.left() - secs; let i = 0;
  for (; i < way.length && w.left() > until; i++) { const [x, , z] = way[i], r = await w.e.walk(x, z, 0.6, 8, { flat: true }); if (r.d > 1.6) { w.say(`   stuck before ${way[i].map((n) => n.toFixed(1))}`, w.text(await w.is())); break; } }
  const v = await w.is(); return w.check(what, Math.hypot(v.x - to[0], v.z - to[2]) < off && Math.abs(v.y - to[1]) < 0.5, `corner ${i} of ${way.length}, ${w.text(v)}`);
}
/** nobody sets him back where he stands */
const stays = async (w, where) => { const v = await w.is(); await w.wait(3500); const q = await w.is(); w.check(`${where}: nobody sets him back`, Math.hypot(v.x - q.x, v.z - q.z) < 0.5 && Math.abs(v.y - q.y) < 0.3, w.text(q)); };
export default [
  ['there', 170, async (w) => {
    await w.open(); await w.put(STREET, 3.5, 1500); if (!await goes(w, 'along the street to the head of the stair', LANDING, 25)) return; if (!await goes(w, 'down the stair and onto the quay', QUAY, 40)) return; await stays(w, 'on the quay');
    if (await goes(w, 'along the quay to the crossway', MOUTH, 40)) if (await goes(w, 'through the rock and in at the warm wall', HALL, 60)) { await goes(w, 'and on to the tables', TABLES, 20); await stays(w, 'in the hall'); }
  }],
  ['back', 170, async (w) => { await w.put(HALL, 0, 1500); if (await goes(w, 'up the stair from the hall to the crossway', MOUTH, 60)) if (await goes(w, 'along the quay', QUAY, 40)) if (await goes(w, 'up to the street', LANDING, 40)) await goes(w, 'and along the street', STREET, 25); }],
  ['river', 60, async (w) => { await w.leaps('the quay\'s open edge', QUAY, -1.9, 9); await w.wait(5000); const v = await w.is(); w.check('he is out of the river again, alive', v.hp > 0 && v.y > 12.4, w.text(v)); }],
  ['again', 60, async (w) => { await w.put(QUAY, 3.4, 1500); await w.wait(2500); await w.again('on the quay'); }],
];
