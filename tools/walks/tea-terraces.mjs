// The Tea Terraces south of the last lawn of Cloud Gardens, by keys: in from the lawn, down all four stairs to the open place and up again; up the drying tower by the hook; the scale men and the
// one who holds the scale; the leaf that has to go to the dryer. As one is who comes there: on level 18.
export const save = 'after-mission-6', as = { level: 18, coins: 600 }, opens = ['tea-terraces'], reads = [['src/districts/tea-terraces/stands.ts', 'STANDS = false', 'STANDS = true']];
// (rings round one middle, as in src/districts/tea-terraces/plan.ts: the angle, and how far out from the terrace's back wall)
const R = [32.5, 27.25, 22, 16.75, 11.5], F = [422, 417.5, 413, 408.5, 404], RAD = Math.PI / 180, ring = (k, t, z = 2.35) => [217 - (R[k] - z) * Math.sin(t * RAD), F[k], 9 - (R[k] - z) * Math.cos(t * RAD)], here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
/** a stair's own places: x along the wall, z out from it, how far up */
const FLIGHTS = [[1, -86, 1], [2, -27, -1], [3, -91, 1], [4, -14, 1]], by = (i, x, z, up) => { const [k, t] = FLIGHTS[i], [a, , b] = ring(k, t, 0); return [a + Math.cos(t * RAD) * x + Math.sin(t * RAD) * z, F[k] + up, b - Math.sin(t * RAD) * x + Math.cos(t * RAD) * z]; };
const down = (i) => { const up = FLIGHTS[i][2]; return [by(i, up * 4.45, -2.6, 4.5), by(i, up * 4.45, 1.3, 4.5), by(i, up * -4.5, 1.3, 0)]; }, end = (i, e) => FLIGHTS[i][1] - FLIGHTS[i][2] * e * Math.atan2(4.45, R[FLIGHTS[i][0]]) / RAD;
const round = (k, a, b) => { const n = Math.max(1, Math.round(Math.abs(b - a) / 12)); return Array.from({ length: n + 1 }, (_, i) => ring(k, a + (b - a) * i / n)); }, back = (way) => [...way].reverse();
async function goes(w, what, way) {
  for (const [x, y, z] of way) { await w.e.walk(x, z, .6, 20, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 1.5 || Math.abs(q.y - y) > .7) { w.check(what, false, `${JSON.stringify(q)}, meant ${x.toFixed(1)}, ${y}, ${z.toFixed(1)}`); return false; } }
  w.check(what, true, w.text(await w.is())); return true;
}
const IN = [[244.93, 422, -27.91], [243.34, 422, -24.37], [237.12, 422, -22.24], [233.51, 422, -19.15]], TOP = round(0, -30, end(0, 1)), SECOND = round(1, end(0, -1.1), end(1, 1)), THIRD = round(2, end(1, -1.2), end(2, 1)), FOURTH = round(3, end(2, -1.2), end(3, 1));
const LEGS = [['in from the last lawn', IN], ['round the top terrace, under the pot', TOP], ['down to the second', down(0)], ['along the second', SECOND], ['down to the third', down(1)], ['along the third', THIRD], ['down to the fourth', down(2)], ['along the fourth', FOURTH], ['down to the open place', [...down(3), [212, 404, 13]]]], SCALES = 'tea-terraces.scales', HEAD = 'tea-terraces.head', first = () => ring(2, -62);
export default [
  ['round', 420, async (w) => {
    if (!(await w.arrives('tea-terraces/stop'))) return; await w.put([244.1, 422.05, -32.6], 0, 2500);
    // (the scale men stand on the third: he fights his way through)
    for (const [what, way] of LEGS) { if (what === 'along the third') await w.gang(SCALES, await here(w).then((q) => [q.x, q.y + .02, q.z]), -110 * RAD + Math.PI, { pays: false }); if (what === 'down to the fourth') await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); if (!(await goes(w, what, way))) return; }
    for (const [what, way] of back(LEGS)) if (!(await goes(w, `${what}: back`, back(way)))) return;
  }],
  ['climb', 120, async (w) => {
    await w.arrives('tea-terraces/stop'); const tower = (z) => { const t = 4.4 * RAD; return [217 - (30.1 - z) * Math.sin(t), 422, 9 - (30.1 - z) * Math.cos(t)]; };
    await w.put([tower(4.2)[0], 422.05, tower(4.2)[2]], Math.PI, 1500);
    for (const [what, y, from] of [['up to the first floor', 428, 4.2], ['on to the top', 433.4, 1.4]]) {
      /* (the line has set him down with his face to the wall: a step to the open edge, and he faces the next iron) */ if (from < 2) await w.e.walk(tower(from)[0], tower(from)[2], .15, 8, { flat: true }); let v = {}; const to = tower(1.7);
      for (let i = 0; i < 3; i++) { await w.p.evaluate(([a, , b, up]) => { const { hero, cam } = window.one.game; cam.yaw = Math.atan2(a - hero.pos.x, b - hero.pos.z) + Math.PI; cam.pitch = Math.atan2(up - hero.pos.y, 6); }, [to[0], 0, to[2], y]); await w.wait(700); await w.key('KeyQ'); await w.wait(2800); v = await w.is(); if (Math.abs(v.y - y) < .6) break; w.say('   not yet:', w.text(v)); }
      if (!w.check(`his line takes him ${what}`, Math.abs(v.y - y) < .6, w.text(v))) return;
    }
  }],
  ['gang', 240, async (w) => {
    // (this one contract, by its name: whoever has walked the round before has it already)
    await w.arrives('tea-terraces/stop'); const paid = () => w.p.evaluate((id) => window.one?.visit?.file?.hero?.live?.get('jobs')?.paid?.[id] ?? 0, SCALES);
    for (let i = 0; i < 3 && !(await paid()); i++) { await w.put(first(), 150 * RAD, 1500); await w.until((q) => q.men, 60, SCALES); if (!(await w.gang(SCALES, first(), 150 * RAD, { pays: false }))) return; await w.wait(3000); }
    w.check('the scale men\'s contract is paid', (await paid()) > 0, w.text(await w.is())); await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); await w.gang(HEAD, ring(3, -72), 160 * RAD, { pays: false });
  }],
];
