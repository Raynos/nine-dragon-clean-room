// Under the Last Roof by keys, for somebody of level 20: from the rock through the door, up all nine floors (stairs, belts, a board, four boards over the drop, rams, a second board), each gang on its way,
// the Governor in the hall on top, the gate behind him, the chest on the roof and the leap from the plank; then the page opened again inside.
export const save = 'after-mission-6', as = { level: 20, coins: 900 };
const X = -213.05, Z = -153.45, F = [400.2, 411, 419, 431, 440, 453, 461.5, 472, 480, 490], HANGS = 446.5;
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; }), at = (a, y, c) => [X + a, y, Z + c];
const tells = (q) => `a ${(q.x - X).toFixed(1)}, y ${q.y.toFixed(1)}, c ${(q.z - Z).toFixed(1)}`;
async function goes(w, what, y, way, near = .7) {
  for (const [a, c] of way) { await w.e.walk(X + a, Z + c, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - X - a, q.z - Z - c) > 1.6) { w.check(what, false, `on the way to ${a}, ${c}: ${tells(q)}`); return false; } }
  const q = await here(w); return w.check(what, Math.abs(q.y - y) < .7, tells(q));
}
const lifts = async (w, id, y) => { const from = Date.now(), v = await w.until((q) => q.y > y - .25, 40); await w.wait(900); return w.check(`the board carries him up to ${y}`, Math.abs(v.y - y) < .5, `${w.text(v)}, ${((Date.now() - from) / 1000).toFixed(0)} s by the wall clock, ${id}`); };
const fights = async (w, id, men, stand, dir) => { await w.put(at(...stand), dir, 1500); await w.until((q) => q.men, 40, id); return w.gang(id, at(...stand), dir, { men, pays: false }); };
export default [
  ['door', 330, async (w) => {
    if (!(await w.open())) return; await w.put([-204, 400, -168], w.SOUTH, 2500);
    if (!(await goes(w, 'from the rock over the boards and in at the door', F[0], [[11.4, -10], [12.8, -7.4], [13.05, -2], [13.05, 1.2]]))) return; await w.shot?.('foot');
    await fights(w, 'last-roof.watch', 4, [11, F[0], 9.6], w.EAST);
    if (!(await goes(w, 'up the first stair to the stores', F[1], [[5, 14.6], [5, 17.1], [14, 17.1], [23.8, 17.1]]))) return;
    if (!(await goes(w, 'through the stores and up the second', F[2], [[18, 13], [17.4, 9.4], [12, 9.4], [2, 4.6], [1.1, 1.4], [8, 1.35], [15, 1.35]]))) return; await w.shot?.('belts');
  }],
  ['belts', 200, async (w) => {
    await w.put(at(16, F[2], 4.4), w.WEST, 1500); if (!(await goes(w, 'against the belts to the board', F[2], [[14, 9.25], [3.8, 9.25], [2.3, 9.25]]))) return; if (!(await lifts(w, 'three', F[3]))) return;
    await goes(w, 'off it', F[3], [[6, 9.4]]); await fights(w, 'last-roof.shift', 4, [12.2, F[3], 9.4], w.EAST); await goes(w, 'up the fourth stair', F[4], [[21, 14.6], [26, 17.1], [18, 17.1], [10.4, 17.1]]);
  }],
  ['boards', 260, async (w) => {
    await w.put(at(16.6, F[4], 3.4), w.WEST, 1500); if (!(await goes(w, 'up to the west gallery', HANGS, [[16, 1.35], [9, 1.35], [4.2, 1.35], [4.2, 8]]))) return; await w.shot?.('boards');
    const plate = (i) => w.p.evaluate((id) => window.one.game.rides.rides.find((r) => r.spec.id === id)?.cars[0].pose.z, `last-roof plate ${i}`);
    for (let i = 0, tries = 0; i <= 4 && tries < 14; tries++) {
      // he looks east, waits until the next board is beside him, runs and leaps
      await w.p.evaluate(() => { window.one.game.cam.yaw = -Math.PI / 2; }); let near = i === 4; for (const end = Date.now() + 40_000; !near && Date.now() < end;) { const z = await plate(i), q = await here(w); near = Math.abs(z - q.z) < .55; if (!near) await w.wait(30); }
      const goal = X + (i < 4 ? [7.64, 11.58, 15.52, 19.46][i] : 23.4) - .2; await w.p.keyboard.down('KeyW'); await w.key('Space', 120); for (const end = Date.now() + 1800; Date.now() < end;) { if ((await here(w)).x > goal - .5) break; await w.wait(20); } await w.p.keyboard.up('KeyW'); await w.wait(450);
      const q = await here(w); if (q.y > HANGS - .5) { w.check(i < 4 ? `he stands on board ${i + 1}` : 'and on the east gallery', true, tells(q)); i++; if (i === 5) break; } else { w.say(`   he fell beside board ${i + 1}: ${tells(q)}`); await w.put(at(4.4, HANGS, 8), w.EAST, 1200); i = 0; }
    }
    if (!w.check('he is over', (await here(w)).x > X + 22 && (await here(w)).y > HANGS - .5, tells(await here(w)))) return; await goes(w, 'up the fifth stair', F[5], [[23.6, 14], [23.2, 17.1], [16, 17.1], [11.2, 17.1]]);
  }],
  ['blades', 240, async (w) => { await w.put(at(11, F[5], 14), w.EAST, 1500); if (!(await goes(w, 'through the lockers', F[5], [[14, 9.4], [16.4, 9.4]]))) return; await fights(w, 'last-roof.blades', 4, [18.6, F[5], 9.4], w.EAST); await goes(w, 'up the sixth stair', F[6], [[24.4, 4.4], [26, 1.35], [18, 1.35], [11, 1.35]]); }],
  ['rams', 200, async (w) => {
    await w.put(at(11, F[6], 4.4), w.EAST, 1500); await w.shot?.('rams'); if (!(await goes(w, 'between the rams to the second board', F[6], [[12.6, 9.25], [17.4, 9.25], [21.6, 9.25], [24.8, 9.25]]))) return; if (!(await lifts(w, 'seven', F[7]))) return;
    await goes(w, 'past the stove and up the eighth stair', F[8], [[20, 9.25], [18.4, 14.4], [17.8, 17.1], [10, 17.1], [3.8, 17.1]]);
  }],
  // he loses: most of the Governor's health is taken by the script, so that both his whistles come, and the hero stands still. Then he gets up, comes back, and the Governor is alone again
  ['lost', 200, async (w) => {
    const men = () => w.p.evaluate(() => window.one.game.fight.foes.filter((f) => f.alive && !f.yielded && f.pos.y > 479 && f.pos.y < 489).map((f) => `${f.den || 'whistled'} ${Math.round(100 * f.hp / f.maxHp)}%`));
    await w.put(at(6, F[8], 11.4), w.EAST, 1500); await w.until((q) => q.men, 40, 'last-roof.governor'); await w.wait(1500);
    await w.p.evaluate(() => { const g = window.one.game.fight.foes.find((f) => f.den === 'last-roof.governor'); g.hp = g.maxHp * .6; }); await w.wait(1200); await w.p.evaluate(() => { const g = window.one.game.fight.foes.find((f) => f.den === 'last-roof.governor'); g.hp = g.maxHp * .3; }); await w.wait(1200);
    const full = await men(); w.check('he whistles twice, for two men each time', full.length === 5, JSON.stringify(full));
    const down = await w.until((q) => q.hp <= 0, 90); w.check('they beat him', down.hp <= 0, w.text(down)); const up = await w.until((q) => q.hp > 0, 60); await w.wait(4000); const q = await here(w); w.check('he gets up again, beside the stove', up.hp > 0 && Math.abs(q.y - F[7]) < 1, `${tells(q)}, ${w.text(await w.is())}`); await w.shot?.('up');
    await w.put(at(6, F[8], 11.4), w.EAST, 1500); await w.until((v) => v.men, 40, 'last-roof.governor'); await w.wait(2500); const again = await men(); w.check('the Governor is alone and whole when he comes back', again.length === 1 && / (9\d|100)%/.test(again[0]), JSON.stringify(again));
  }],
  ['governor', 330, async (w) => {
    await w.put(at(19, F[7], 11), w.WEST, 1500); const fit = await w.until((q) => q.hp > 1100, 60); w.check('he gets his breath back beside the stove', fit.hp > 1100, w.text(fit));
    await w.put(at(3.8, F[8], 14.6), w.EAST, 2000); const shut = await w.p.evaluate(() => window.one.game.fight.foes.filter((f) => f.den === 'last-roof.governor').map((f) => f.kind?.name ?? f.name ?? '')); w.say('   there stands:', JSON.stringify(shut)); await w.shot?.('hall');
    if (!(await fights(w, 'last-roof.governor', 1, [6, F[8], 11.4], w.EAST))) return; await w.wait(1500);
    if (!(await goes(w, 'the gate is open, and he comes out on the roof', F[9], [[20.4, 11.6], [24.6, 5], [24.9, 1.35], [16, 1.35], [7.4, 1.4]]))) return; await w.shot?.('roof');
    await w.e.walk(X + 10.4, Z + 5.4, .8, 12, { flat: true }); const v = await w.until((q) => q.use, 6); w.check('nobody is after him any more, and the chest on the roof is to be had', !!v.use && !/after you/.test(v.use) && !v.after, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(2500); w.say('   it says:', await w.words(500)); const now = await w.is(); w.check('and it is open', now.use !== v.use, w.text(now));
      /* (the first iron chest that opened took all chests and telescopes of its place with it, 24 December: here two others and the telescope have to be drawn after it) */ const lies = await w.p.evaluate(() => { const out = []; window.one.game.scene.traverse((o) => { if (o.name === 'finds of the catalogue') out.push(o.children.map((m) => `${m.name}: ${(m.geometry.index?.count ?? 0) / 3}`)); }); return out; }); w.check('the other chests and the telescope are still there', lies.some((l) => l.length === 2 && l.every((m) => !/: 0$/.test(m))), JSON.stringify(lies)); }
    await goes(w, 'to the plank', F[9], [[7.4, 2.2], [6.65, 1.6]]); await w.p.evaluate(() => { window.one.game.cam.yaw = 0; }); await w.p.keyboard.down('KeyW'); await w.wait(1500); await w.key('Space', 100); await w.wait(1200); await w.p.keyboard.up('KeyW');
    const down = await w.until((q) => q.y < 470, 30); let q = await here(w), last = q.y + 1; for (const end = Date.now() + 90_000; Date.now() < end && Math.abs(q.y - last) > .02;) { last = q.y; await w.wait(700); q = await here(w); } const is = await w.is(); w.check('he leaps from the roof and lands alive', down.y < 470 && is.hp > 0, `${tells(q)}, ${w.text(is)}`);
  }],
  ['coal', 120, async (w) => { for (const [what, a, c] of [['the wood', 14, 5.8], ['the stove', 5.6, 6]]) { await w.put(at(a + .8, F[7], c + 1.2), w.WEST, 1500); await w.e.walk(X + a, Z + c + .6, .5, 10, { flat: true }); const v = await w.until((q) => q.use, 5); if (!w.check(`he gets to it: ${what}`, !!v.use, w.text(v))) return; await w.key('KeyE'); await w.wait(1500); } }],
  ['again', 90, async (w) => { await w.put(at(19, F[7], 11), w.WEST, 1500); await w.again('beside the stove'); }],
  /* every contract of the house has been paid by now */ ['paid', 30, async (w) => { const paid = Object.keys(await w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.paid ?? {})); for (const id of ['last-roof.watch-off', 'last-roof.shift-ends', 'last-roof.blades-out', 'last-roof.governor-stops', 'last-roof.coal']) w.check(`the contract ${id} is paid`, paid.includes(id)); }],
];
