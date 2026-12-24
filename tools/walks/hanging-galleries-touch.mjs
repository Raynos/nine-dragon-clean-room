// The Hanging Galleries by fingers on an upright phone: from the letter walk up two of the narrow stairs, along both storeys, and down again. (By keys, all four storeys and the gangs: hanging-galleries.)
export const touch = true, save = 'after-mission-6', as = { level: 18, coins: 600 }, size = { width: 390, height: 844 };
// (slices of the tower as in src/districts/tower-walk/plan.ts: x along the wall, z out from it)
const UP = 250.04, F = [0, 1, 2, 3].map((k) => 259.5 + k * 205.5 / 54), at = (n, x, z, y) => { const a = (n + .5) * 11.25 * Math.PI / 180, t = Math.PI / 2 - a; return [120 + Math.cos(a) * 45 + Math.cos(t) * x + Math.sin(t) * z, y, 140 + Math.sin(a) * 45 - Math.sin(t) * x + Math.cos(t) * z]; }, faces = (n, turn) => (90 - (n + .5) * 11.25 + turn) * Math.PI / 180;
const STICK = [86, 640];
/** by the thumb to a place; the lens turns as the other thumb would drag it. `leaves`: the thumb lets go as soon as this is so */
async function goes(w, x, z, near = .5, secs = 14, leaves = () => false) {
  const end = Date.now() + secs * 1000; let v = await w.is(), down = false;
  while (Date.now() < end && Math.hypot(v.x - x, v.z - z) > near && !leaves(v)) {
    const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-.35, Math.min(.35, t)); cam.yaw += by; return t - by; }, [x, z]);
    if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 50 * Math.sin(off), STICK[1] - 50 * Math.cos(off)); await w.wait(34); v = await w.is();
  }
  if (down) await w.finger.up(1); await w.wait(300); return w.is();
}
const along = (k, from, to, z = 2.5) => { const out = [], step = Math.sign(to - from); for (let n = from; n !== to + step; n += step) out.push([n, 0, z, F[k]]); return out; };
const MID = (UP + F[0]) / 2, A = [[26, 4.6, 4.65, UP], [26, -3.7, 4.65, MID], [26, -3.7, 3.35, MID], [26, 4.4, 3.35, F[0]]], B = [[29, 3.6, 4.35, F[0]], [29, -3.5, 4.35, F[1]]], C = [[23, -3.6, 4.35, F[1]], [23, 3.5, 4.35, F[2]]], D = [[29, 3.6, 4.35, F[2]], [29, -3.5, 4.35, F[3]]];
// (from a stair's head round its opening, by the wall, to the slice it leads to; and the other way about before he goes down)
const HEAD = (k, n, x) => [[n, x, 1.9, F[k]], [n, -x, 1.9, F[k]]], back = (way) => [...way].reverse();
async function way(w, what, line) {
  for (const [i, [n, a, b, y]] of line.entries()) { const [x, , z] = at(n, a, b, y), v = await goes(w, x, z, .5, 18); if (Math.hypot(v.x - x, v.z - z) > 1.3 || Math.abs(v.y - y) > .8) return w.check(`${what}: corner ${i + 1} of ${line.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
export default [
  ['up', 300, async (w) => {
    if (!(await w.arrives('letter-walk/stop'))) return; await w.put(at(25, -2.6, 4.2, UP + .05), faces(25, -90), 2500);
    for (const [what, line] of [['by the thumb up the scaffold stair', A], ['along the first storey', [[26, 4.4, 1.6, F[0]], [26, -2, 1.6, F[0]], ...along(0, 27, 28)]], ['up to the second', B], ['along the second storey', [...HEAD(1, 29, -3.6), ...along(1, 28, 24)]]]) if (!(await way(w, what, line))) return;
  }],
  ['down', 300, async (w) => {
    await w.arrives('hanging-galleries/stop'); await w.put(at(27, 0, 2.5, F[1] + .1), faces(27, -90), 1500);
    for (const [what, line] of [['and down to the first', [[28, 0, 2.5, F[1]], ...back(HEAD(1, 29, -3.6)), ...back(B)]], ['and to the letter walk', [[28, 0, 2.5, F[0]], [27, 0, 1.8, F[0]], [26, -2, 1.6, F[0]], [26, 4.4, 1.6, F[0]], ...back(A)]]]) if (!(await way(w, what, line))) return;
  }],
];
