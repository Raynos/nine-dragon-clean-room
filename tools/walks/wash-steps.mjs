// The washers' bank on the river's other side, by keys: from the boat builders over the third bridge, south past the tea counter to the end and back north through the yard to the tower; out on the landing
// stage; down the stone steps into the river and out again; up the drying tower; the sheet thieves; ash and washing.
export const save = 'square', as = { level: 9, coins: 0 }, opens = ['riverside', 'boat-yards', 'wash-steps'];
const Y = 64.08, GANG = 'wash-steps.sheets', X = -30.2, Z = -202.2;
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
async function goes(w, what, way, { y = Y, near = 1, off = 3, slack = .6 } = {}) {
  for (const [x, z, up = y] of way) { await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > off || Math.abs(q.y - up) > slack) { w.check(what, false, `on the way to ${x}, ${z}, y ${up}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const use = async (w, what) => { const v = await w.is(); const ok = w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } return ok; };
/** up the tower's flights, corner by corner, 2.2 m from one to the next (boat-yards/turns.ts) */
const climbs = (w) => { const M = 1.92, corner = [[1, 1], [1, -1], [-1, -1], [-1, 1]], way = [[X + M, Z + M + 1.2]]; for (let i = 0; i <= 5; i++) { const [a, b] = corner[i % 4]; way.push([X + a * M, Z + b * M, 64.03 + i * 2.2]); } /* (the last flight ends in the north-east: along the north side, and in) */ way.push([X, Z - M, 75.03], [X, Z, 75.03]); return goes(w, 'up all the steps of the drying tower', way, { near: .4, off: 1, slack: .5 }); };
export default [
  ['round', 300, async (w) => {
    if (!(await w.arrives('boat-yards/stop'))) return;
    await w.put([-66, Y, -160], w.EAST, 1500); if (!await goes(w, 'from the boat builders over the third bridge', [[-62, -160], [-55, -160, 67.8], [-46, -160, 67.8], [-37.4, -160, 67.8], [-28.6, -160], [-29, -157.4], [-33, -156]])) return;
    await goes(w, 'south along the bank to its end', [[-35.4, -154], [-35.4, -146], [-35, -134], [-34.6, -124], [-33.6, -118.4]]);
    await goes(w, 'and north past the houses and the coppers to the foot of the tower', [[-34.6, -124], [-35, -134], [-35.4, -146], [-35.4, -156], [-35.6, -164], [-34.4, -173], [-34.4, -182], [-34.4, -191], [-34.4, -198]]);
  }],
  ['stage', 60, async (w) => { await w.put([-35, Y, -128], w.WEST, 1500); await goes(w, 'out on the landing stage', [[-39, -128], [-43, -128]], { near: .6 }); await goes(w, 'and back', [[-39, -128], [-35, -128]]); }],
  ['steps', 70, async (w) => { await w.put([-35.2, Y, -182.2], w.WEST, 1500); await w.e.walk(-41.6, -182.2, .7, 12, { flat: true }); const low = await here(w); w.check('down the stone steps into the river', low.y < 63, JSON.stringify(low)); await w.e.walk(-35.2, -182.2, .7, 16, { flat: true }); const up = await here(w); w.check('and out again', up.y > 63.9, JSON.stringify(up)); }],
  ['tower', 120, async (w) => { await w.put([-33.6, Y, -198.4], w.EAST, 1500); await climbs(w); }],
  ['gang', 240, async (w) => {
    await w.put([-34.4, Y, -182], w.NORTH, 1500); const paid = () => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), had = await paid();
    for (let i = 0; i < 3 && (await paid()) === had; i++) { await w.until((q) => q.men, 90, GANG); if (!(await w.gang(GANG, [-34, Y, -193.8], w.SOUTH, { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid()) > had, w.text(await w.is()));
  }],
  ['work', 330, async (w) => {
    await w.put([-36.4, Y, -128], w.WEST, 1500); await w.e.walk(-39.6, -128, .4, 12, { flat: true }); if (await use(w, 'the ash is to be had')) { await w.put([-35.6, Y, -173.2], w.NORTH, 1500); await w.e.walk(-33.7, -175.9, .4, 12, { flat: true }); await use(w, 'and she takes it'); }
    // (the thieves are at the tower's foot, and nobody hands him anything while they are after him)
    await w.put([-34.4, Y, -182], w.NORTH, 1500); await w.until((q) => q.men, 90, GANG); if (!(await w.gang(GANG, [-34, Y, -193.8], w.SOUTH, { pays: false }))) return; await w.wait(2500);
    await w.put([-34.4, Y, -181.9], w.NORTH, 1200); if (!await use(w, 'the washing is to be had')) return; await w.put([-33.6, Y, -198.4], w.EAST, 1200); if (!await climbs(w)) return; const { coins } = await w.is();
    /* (the look-out is up here too: he goes right up to her, and it counts when he is paid) */ await w.e.walk(X - .5, Z - .4, .25, 8, { flat: true }); await use(w, 'something is to be done by the girl on the tower'); const v = await w.until((q) => q.coins > coins, 6); w.check('she takes the washing and pays', v.coins > coins, w.text(v));
  }],
];
