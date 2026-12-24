// From Riverside to the Foundry on foot, by keys: down from the southern bridge, along the river's eastern bank, past the fall and under the edge of the deck, up the steps and through
// the workshop into the Foundry's street; and all the way back. Then leaps at the fences, the rails over the gorge and the boards.
export const save = 'after-mission-6', as = { level: 10, coins: 100 };
const Y = 64.1;
/** the middle of the way (WAY in src/districts/river-bank/plan.ts), every other corner */
const WAY = [[-43.8, -64], [-46.9, -56], [-50.2, -47.6], [-51.6, -43], [-51.6, -36], [-52, -33.3, .5], [-53.6, -32.2, .5], [-55.4, -28], [-54.2, -21], [-50.4, -15], [-49.9, -4], [-50.4, 8], [-49.8, 19], [-49.2, 28], [-51, 35], [-55.2, 40.4], [-55, 47], [-53.4, 54], [-52.6, 63], [-51.7, 71], [-51.4, 78.5], [-48.6, 88], [-45.7, 98], [-43.6, 104.4]];
const go = async (w, what, way, y) => { for (const [i, [x, z, near = .7]] of way.entries()) { await w.e.walk(x, z, near, 14, { flat: true }); /* (the shutter breakers stand beside the way) */ for (let k = 0; k < 3 && (await w.e.see())?.men.length; k++) { const r = await w.e.fight(70); w.say('   a fight on the way', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, low: r.low })); if (r.down) break; await w.e.walk(x, z, near, 14, { flat: true }); } const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${z}; ${w.text(v)}`); } const v = await w.is(); return w.check(what, y === undefined || Math.abs(v.y - y) < .4, w.text(v)); };
/** through the workshop: from the foot of its steps up to its deck, and out into the street */
const PASSAGE = [[-43.2, 107.3], [-46.4, 107.6], [-51, 108.2], [-56.5, 108.8]];
export default [
  ['shutters', 170, async (w) => { if (await w.arrives('riverside/stop')) await w.gang('river-bank.shutters', [-51.5, Y, 9.5], w.SOUTH, { men: 3, pays: false }); }],
  ['there', 170, async (w) => {
    if (!(await w.arrives('riverside/stop'))) return; await w.put([-61.4, Y, -70.6], w.NORTH, 1200);
    if (!(await go(w, 'over the southern bridge', [[-61, -73], [-59.2, -80.6], [-50, -82], [-41.2, -82], [-41.15, -80], [-41.6, -73]], 64))) return;
    if (!(await go(w, 'along the bank as far as the last fence', WAY, 64))) return; await go(w, 'up the steps and through the workshop into the street', PASSAGE, 65);
  }],
  ['back', 170, async (w) => {
    const v = await w.is(); if (v.z < 100) await w.put([-56.5, 65.1, 108.8], w.EAST, 2500); if (!(await go(w, 'out at the back again', [...PASSAGE].reverse(), 64))) return;
    if (!(await go(w, 'back along the bank', [...WAY].reverse(), 64))) return; await go(w, 'and up to the bridge', [[-41.6, -72.6], [-41.15, -73.2], [-41.15, -80.6], [-50, -82]], 67.8);
  }],
  // the river's side of the three houses, and the corner over the gorge
  ['water', 100, async (w) => { await w.put([-55.8, Y, -28.4], w.WEST, 1500); await go(w, 'round the houses on the river\'s side to the fall', /* over the night fishers' planks */ [[-59, -27.1], [-61.2, -24.4], [-63.7, -19.1], [-66.6, -13.4], [-68, -7.7, .5], [-69.6, 0, .5], [-70.2, 5.2], [-69.4, 8.4], [-65, 14.6]], 64); await go(w, 'and along the rail to the way', [[-63.6, 26], [-63.6, 38], [-56, 41]], 64); }],
  // off the kerb into the river: he gets out again, left alone or by keys. And over the fall: 50 m down, and he is set back unharmed or finds a way
  ['river', 150, async (w) => {
    const here = () => w.p.evaluate(() => { const { hero } = window.one.game; return { st: hero.st, x: hero.pos.x, y: hero.pos.y, z: hero.pos.z, hp: Math.round(window.one.game.fight.fighter.hp) }; }), said = (v) => `${v.st} ${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)}, hp ${v.hp}`;
    for (const [i, [x, z]] of [[-46.4, -60], [-50, -50], [-55, -38.4], [-65, -15], [-68.4, 2]].entries()) {
      await w.put([x, Y, z], w.WEST, 700); await w.p.keyboard.down('KeyW'); await w.wait(900); await w.key('Space'); await w.wait(900); await w.p.keyboard.up('KeyW'); await w.wait(300); const wet = await here(); let v = wet, t = 0; if (i % 2) await w.p.keyboard.down('KeyS');
      for (; t < 14 && !(v.st === 'move' && v.y > 63.9); t += .25) { await w.wait(250); v = await here(); } if (i % 2) await w.p.keyboard.up('KeyS');
      w.check(`from ${x}, ${z} into the river, and ${i % 2 ? 'by keys' : 'left alone'} he is out again`, wet.y < 63.8 && v.st === 'move' && v.y > 63.9 && v.hp > 0, `wet ${said(wet)}; after ${t.toFixed(1)} s ${said(v)}`);
    }
    await w.put([-77.5, 62.9, 3], w.SOUTH, 400); await w.p.keyboard.down('KeyW'); let low = Infinity; for (let i = 0; i < 24; i++) { await w.wait(250); low = Math.min(low, (await here()).y); } await w.p.keyboard.up('KeyW'); await w.wait(9000); const v = await here(); w.check('swept over the fall he lives, and stands on ground he can walk', v.hp > 0 && v.st === 'move', `lowest ${low.toFixed(1)}; ${said(v)}`);
  }],
  ['leaps', 170, async (w) => {
    // (nothing unseen holds him in the free city: over the gorge he falls, the umbrella opens, and he lives. Its ground lies at 10)
    const DEEP = 8, S = w.SOUTH, N = w.NORTH, E = w.EAST, W = w.WEST;
    for (const [what, x, z, turn, low] of [['the rail at the fall', -69.4, 9, S, DEEP], ['the corner over the gorge', -66.8, 10, S, DEEP], ['the rail over the gorge', -64.6, 24, W, DEEP], ['the same between two posts', -64.6, 18.6, W, DEEP], ['the same by its end', -64.4, 40, W, DEEP], ['the rail on the deck', -59.6, 48, W, 63], ['the deck farther on', -57, 66, W, 63], ['the boards behind the workshops', -50.6, 90, W, 63],
      ['the first fence', -43.4, -61.4, E, 63], ['the fence by the baskets', -48.6, -47, E, 63], ['the fence at the drum', -46.4, -23, E, 63], ['the long fence', -45, 92, E, 63], ['the last fence', -43.4, 108.6, S, 63], ['the wall\'s fence', -50.6, 70, E, 63], ['the northern gap', -43, -70, E, 63]]) if (w.left() > 9) await w.leaps(what, [x, Y, z], turn, low);
  }],
];
