// The lunch line and the pot line by fingers on an upright phone: from the north road through the low wall, along the rope and out again; and over the workshops' edge down to the rails and along them to
// the slag heap. (By keys: lunch-line, pot-line.)
export const opens = ['lunch-line', 'pot-line'], touch = true, save = 'after-mission-6', as = { level: 11, coins: 300 }, size = { width: 390, height: 844 };
const STICK = [86, 640], heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the thumb to a place; the lens turns as the other thumb would drag it */
async function goes(w, x, z, near = .5, secs = 14) {
  const end = Date.now() + secs * 1000; let v = await w.is(), down = false;
  while (Date.now() < end && Math.hypot(v.x - x, v.z - z) > near) {
    const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-.35, Math.min(.35, t)); cam.yaw += by; return t - by; }, [x, z]);
    if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 50 * Math.sin(off), STICK[1] - 50 * Math.cos(off)); await w.wait(34); v = await w.is();
  }
  if (down) await w.finger.up(1); await w.wait(300); return w.is();
}
async function way(w, what, line) {
  for (const [i, [x, y, z, near = .7]] of line.entries()) { await heals(w); const v = await goes(w, x, z, near); if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - y) > .8) return w.check(`${what}: corner ${i + 1} of ${line.length}`, false, `meant ${x}, ${y}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
const Y = 250.12, YARD = [[-107.4, Y, -101.7], [-113.6, Y, -103.6], [-117.6, Y, -105.4], [-117.6, Y, -114], [-117.8, Y, -124], [-117.7, Y, -133.4], [-112.6, Y, -133.8], [-106.8, Y, -133]];
const F = 64.05, RAD = Math.PI / 180, at = (deg, r) => [-126 + r * Math.cos(deg * RAD), F, 122 + r * Math.sin(deg * RAD)], RAILS = [[-99.6, 64.2, 74, .5], [-95.4, 65, 73.2], [-93.4, 65, 77], [-94.2, 65, 83.6], [-94.8, 65, 85.8, .35], [-94, 65, 87.4, .5], [-96.4, F, 88.6], at(-48, 43.4), ...[-42, -34, -26, -18, -10, -2, 6, 14, 22, 30, 38, 46, 54].map((d) => at(d, 39.1)), at(58, 39.1), [-107.4, F, 158.4]];
export default [
  ['lunch', 200, async (w) => { if (!(await w.arrives('kitchen-line/stop'))) return; await w.put([-101.4, Y + .1, -103], -Math.PI / 2, 4000); await way(w, 'by the thumb through the wall, along the rope and out again', YARD); }],
  ['pots', 260, async (w) => { await w.put([-101.6, 64.1, 76.2], Math.PI / 2, 5000); await way(w, 'by the thumb down to the rails and along them to the slag heap', RAILS); }],
];
