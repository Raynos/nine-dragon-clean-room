// The floating market by fingers on an upright phone: from the quay on to a boat and the next one, into the canal and out of it by the steps with the thumb alone, and down the canal on the raft.
// (By keys: floating-market.)
export const touch = true, save = 'after-mission-2', as = { level: 7, coins: 40 }, size = { width: 390, height: 844 };
const STICK = [86, 640], Y = 64.03, D = 64;
/** by the thumb to a place; the lens turns as the other thumb would drag it. `leaves`: the thumb lets go as soon as this is so */
async function goes(w, x, z, near = .5, secs = 14, leaves = () => false) {
  const end = Date.now() + secs * 1000; let v = await w.is(), down = false;
  while (Date.now() < end && Math.hypot(v.x - x, v.z - z) > near && !leaves(v)) {
    const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-.35, Math.min(.35, t)); cam.yaw += by; return t - by; }, [x, z]);
    if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 50 * Math.sin(off), STICK[1] - 50 * Math.cos(off)); await w.wait(34); v = await w.is();
  }
  if (down) await w.finger.up(1); await w.wait(300); return w.is();
}
async function way(w, what, line, tall = .7) {
  for (const [i, [x, z, y = D, near = .5]] of line.entries()) { const v = await goes(w, x, z, near); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - y) > tall) return w.check(`${what}: corner ${i + 1} of ${line.length}`, false, `meant ${x}, ${y}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
const raft = (w, x, tries = 60) => w.p.evaluate(async ([a, n]) => { for (let i = 0; i < n; i++) { const r = window.one.game.rides.rides.find((q) => q.spec.id === 'floating-market'); if (r && r.at !== null && Math.abs(r.cars[0].pose.x - a) < .1) return true; await new Promise((f) => { setTimeout(f, 500); }); } return false; }, [x, tries]);
export default [
  ['boats', 150, async (w) => {
    if (!(await w.arrives('floating-market/stop'))) return; await w.put([-28, Y, -86.6], 0, 2000);
    await way(w, 'by the thumb from the quay on to one boat and the next, and back', [[-28.4, -84.2], [-27.4, -82.7], [-28.4, -84.2], [-28, -86.6, Y]]);
  }],
  ['water', 120, async (w) => {
    await w.put([-22, Y, -78.4], Math.PI, 1500); let v = await goes(w, -22, -81.4, .3, 8, (q) => q.y < 63.2); await w.wait(700); v = await w.is(); w.check('he falls into the canal and stands in it', v.y < 63.2, w.text(v));
    await way(w, 'and the thumb alone brings him out by the steps', [[-20.6, -82.6, 62.5], [-20.3, -83, 62.5], [-20.3, -86.4, Y, .6]], .8);
  }],
  ['raft', 180, async (w) => {
    await w.put([-28.6, Y, -77.4], Math.PI, 1500); await goes(w, -30.4, -78, .4); w.check('the raft comes to where he waits', await raft(w, -30.6), w.text(await w.is()));
    await goes(w, -30.4, -80.4, .5, 8); let v = await w.until((q) => q.x > -13, 45); w.check('it carries him down the canal, his thumb off the glass', v.x > -13 && v.y > 63.8, w.text(v)); await w.wait(1500);
    v = await goes(w, -11.6, -78.2, .5, 8); w.check('and he steps off on the eastern quay', v.z > -78.9 && v.y > 63.8, w.text(v));
  }],
];
