// The Hanging Galleries before the New Tower, by keys: up from the letter walk by the scaffold stair, along all four storeys and back down again; up to the crane and the lookout by the hook; the toll
// men and their foreman; and the curtains for the top. As one is who comes there: on level 18.
export const save = 'after-mission-6', as = { level: 18, coins: 600 }, opens = ['hanging-galleries'];
// (slices of the tower as in src/districts/tower-walk/plan.ts: x along the wall, z out from it)
const UP = 250.04, F = [0, 1, 2, 3].map((k) => 259.5 + k * 205.5 / 54), at = (n, x, z, y) => { const a = (n + .5) * 11.25 * Math.PI / 180, t = Math.PI / 2 - a; return [120 + Math.cos(a) * 45 + Math.cos(t) * x + Math.sin(t) * z, y, 140 + Math.sin(a) * 45 - Math.sin(t) * x + Math.cos(t) * z]; }, faces = (n, turn) => (90 - (n + .5) * 11.25 + turn) * Math.PI / 180;
const TOLL = 'hanging-galleries.toll', TOP = 'hanging-galleries.foreman', here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
/** on foot from each to the next: [slice, x, z, y] */
async function goes(w, what, way) {
  for (const [n, a, b, y] of way) { const [x, , z] = at(n, a, b, y); await w.e.walk(x, z, .6, 20, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 1.5 || Math.abs(q.y - y) > .7) { w.check(what, false, `on the way to slice ${n}, ${a}, ${b}, ${y.toFixed(2)}: ${JSON.stringify(q)}, meant ${x.toFixed(1)}, ${z.toFixed(1)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const along = (k, from, to, z = 2.5) => { const out = [], step = Math.sign(to - from); for (let n = from; n !== to + step; n += step) out.push([n, 0, z, F[k]]); return out; };
const MID = (UP + F[0]) / 2, A = [[26, 4.6, 4.65, UP], [26, -3.7, 4.65, MID], [26, -3.7, 3.35, MID], [26, 4.4, 3.35, F[0]]], B = [[29, 3.6, 4.35, F[0]], [29, -3.5, 4.35, F[1]]], C = [[23, -3.6, 4.35, F[1]], [23, 3.5, 4.35, F[2]]], D = [[29, 3.6, 4.35, F[2]], [29, -3.5, 4.35, F[3]]];
// (from a stair's head round its opening, by the wall, to the slice it leads to; and the other way about before he goes down)
const HEAD = (k, n, x) => [[n, x, 1.9, F[k]], [n, -x, 1.9, F[k]]], back = (way) => [...way].reverse();
export default [
  ['round', 420, async (w) => {
    if (!(await w.arrives('letter-walk/stop'))) return; await w.put(at(25, -2.6, 4.2, UP + .05), faces(25, -90), 2500);
    const legs = [['up the scaffold stair', A], ['along the first storey', [[26, 4.4, 1.6, F[0]], [26, -2, 1.6, F[0]], ...along(0, 27, 28)]], ['up to the second', B], ['along the second storey', [...HEAD(1, 29, -3.6), ...along(1, 28, 24)]], ['up to the third', C]];
    for (const [what, way] of legs) if (!(await goes(w, what, way))) return;
    // (the toll men stand on the third: he fights his way through)
    await w.gang(TOLL, await here(w).then((q) => [q.x, q.y + .02, q.z]), faces(25, -90), { pays: false });
    for (const [what, way] of [['along the third storey', [...back(HEAD(2, 23, -3.6)), ...along(2, 24, 28)]], ['up to the fourth', D], ['along the fourth storey', [...HEAD(3, 29, -3.6), [28, 0, 2.8, F[3]], [27, 0, 2.8, F[3]]]]]) if (!(await goes(w, what, way))) return;
    for (const [what, way] of [['down to the third', [...back(HEAD(3, 29, -3.6)), ...back(D)]], ['down to the second', [[27, 0, 2.6, F[2]], [25, 0, 2.6, F[2]], [24, 0, 2.6, F[2]], ...HEAD(2, 23, -3.6), ...back(C)]], ['down to the first', [...along(1, 24, 28), ...back(HEAD(1, 29, -3.6)), ...back(B)]], ['and down to the letter walk', [[28, 0, 2.5, F[0]], [27, 0, 1.8, F[0]], [26, -2, 1.6, F[0]], [26, 4.4, 1.6, F[0]], ...back(A)]]]) if (!(await goes(w, what, way))) return;
  }],
  ['climb', 120, async (w) => {
    await w.arrives('hanging-galleries/stop'); await w.put(at(25, .4, 4.4, F[3] + .1), faces(25, 180), 1500);
    for (const [what, to, up] of [['up to the crane', at(25, 0, 2.6, 0), 6.2], ['on to the lookout', at(25, -4.4, 4.65, 0), 11.8]]) {
      if (up > 7) { const [x, , z] = at(25, -1.2, 3.7, 0); await w.e.walk(x, z, .4, 8, { flat: true }); } let v = {}; const floor = F[3] + up; for (let i = 0; i < 3; i++) { await w.p.evaluate(([a, , b, y]) => { const { hero, cam } = window.one.game; cam.yaw = Math.atan2(a - hero.pos.x, b - hero.pos.z) + Math.PI; cam.pitch = Math.atan2(y - hero.pos.y, 6); }, [to[0], 0, to[2], floor]); await w.wait(700); await w.key('KeyQ'); await w.wait(2800); v = await w.is(); if (Math.abs(v.y - floor) < .6) break; w.say('   not yet:', w.text(v)); }
      if (!w.check(`his line takes him ${what}`, Math.abs(v.y - floor) < .6, w.text(v))) return;
    }
  }],
  ['gang', 240, async (w) => {
    await w.arrives('hanging-galleries/stop'); const paid = () => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), had = await paid();
    for (let i = 0; i < 3 && (await paid()) === had; i++) { await w.put(at(25, 3.4, 2.6, F[2] + .1), faces(25, -90), 1500); await w.until((q) => q.men, 60, TOLL); if (!(await w.gang(TOLL, at(25, 3.4, 2.6, F[2] + .1), faces(25, -90), { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid()) > had, w.text(await w.is())); await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); await w.gang(TOP, at(25, 3.4, 2.6, F[3] + .1), faces(25, -90), { pays: false });
  }],
];
