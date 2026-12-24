// The boat builders' bank north of Riverside's quay, by keys: from the quay's stop along the river into the yard, by the lane to the fish square under the dam and back along the water; the third
// bridge; the crane, up all its steps; the slip, down into the river and out again; the timber thieves; tar and supper.
export const save = 'square', as = { level: 9, coins: 0 }, opens = ['riverside', 'boat-yards'];
const Y = 64.08, GANG = 'boat-yards.timber';
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
async function goes(w, what, way, { y = Y, near = 1, off = 3, slack = .6 } = {}) {
  for (const [x, z, up = y] of way) { await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > off || Math.abs(q.y - up) > slack) { w.check(what, false, `on the way to ${x}, ${z}, y ${up}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const use = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
export default [
  ['round', 300, async (w) => {
    if (!(await w.arrives('riverside/stop'))) return;
    await goes(w, 'from the quay\'s stop to its northern end and on along the river', [[-62, -84], [-64.6, -100], [-66.4, -110], [-68.3, -114], [-68.3, -122.6], [-63, -125.6], [-57.9, -130], [-57.9, -142]]);
    await goes(w, 'through the yard, round the boat\'s bow, and by the lane to the fish square', [[-60.4, -146.8], [-69.8, -148.4], [-69.4, -156.6], [-72.4, -168], [-70.6, -178], [-70.6, -194], [-70, -203.6]]);
    await goes(w, 'back along the water and through the yard to the quay', [[-65.4, -195], [-56.6, -194], [-56.2, -180], [-56.2, -167], [-58, -164], [-66, -162.6], [-69.4, -156.6], [-69.8, -148.4], [-60.4, -146.8], [-57.9, -142], [-57.9, -129], [-63, -125.6], [-68.3, -122.6], [-68.3, -114], [-66.4, -108]]);
  }],
  ['bridge', 90, async (w) => { await w.put([-66, Y, -160], w.EAST, 1500); await goes(w, 'up the steps on to the third bridge, over it and down on the other bank', [[-62, -160], [-55, -160, 67.8], [-46, -160, 67.8], [-37.4, -160, 67.8], [-29.4, -160]]); await goes(w, 'and back', [[-37.4, -160, 67.8], [-55, -160, 67.8], [-65, -160]]); }],
  ['crane', 120, async (w) => {
    // its corners in turn, 2.2 m from one to the next
    const X = -60.6, Z = -199.4, M = 1.92, corner = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; await w.put([-57, Y, -195.6], w.SOUTH, 1500); const way = [[X + M, Z + M + 1.2]]; for (let i = 0; i <= 6; i++) { const [a, b] = corner[i % 4]; way.push([X + a * M, Z + b * M, 64.03 + i * 2.2]); } way.push([X - M, Z, 77.23], [X, Z, 77.23]);
    await goes(w, 'up all the steps of the crane on to its deck', way, { near: .4, off: 1, slack: .5 });
  }],
  ['slip', 60, async (w) => { await w.put([-56, Y, -154.6], w.EAST, 1500); for (const [x, z] of [[-54.6, -153.3], [-47.4, -151.6]]) await w.e.walk(x, z, .8, 12, { flat: true }); const low = await here(w); w.check('down the slip into the river', low.y < 63.4, JSON.stringify(low)); for (const [x, z] of [[-54.4, -153.2], [-56, -154.8]]) await w.e.walk(x, z, .8, 16, { flat: true }); const up = await here(w); w.check('and out again', up.y > 63.9, JSON.stringify(up)); }],
  ['gang', 240, async (w) => {
    await w.put([-70.6, Y, -178], w.SOUTH, 1500); const paid = () => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), had = await paid();
    for (let i = 0; i < 3 && (await paid()) === had; i++) { await w.until((q) => q.men, 90, GANG); if (!(await w.gang(GANG, [-74.4, Y, -160.4], w.SOUTH, { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid()) > had, w.text(await w.is()));
  }],
  ['work', 330, async (w) => {
    // (the timber men are 9 m from the tar, and nobody hands him anything while they are after him)
    await w.put([-70.6, Y, -178], w.SOUTH, 1500); await w.until((q) => q.men, 90, GANG); if (!(await w.gang(GANG, [-74.4, Y, -160.4], w.SOUTH, { pays: false }))) return; await w.wait(2500);
    await w.put([-64, Y, -154.6], w.SOUTH, 1500); await w.e.walk(-66.5, -153.8, .3, 12, { flat: true }); await use(w, 'the tar is to be had'); await w.e.walk(-59, -154.9, .5, 12, { flat: true }); await use(w, 'and she takes it');
    await w.put([-78.6, Y, -199.6], w.NORTH, 1500); await w.e.walk(-79.2, -203.4, .5, 12, { flat: true }); await use(w, 'the fish is to be had'); await w.e.walk(-65.7, -198.8, .5, 16, { flat: true }); await use(w, 'and the crane hand takes it');
  }],
];
