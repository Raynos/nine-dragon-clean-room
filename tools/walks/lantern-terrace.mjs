// The terrace over the gorge, the tailors' lane and the cross street, by keys: from the travel stop through the new gate in the square's south-west, down the terrace to the sea and round by
// the shut stalls and the hall back to it; the gang in the lane; the two cups of tea; and leaps at the rail, at each of its corners. As a newcomer is: on the first level.
export const save = 'square', as = { level: 1, coins: 0 }, opens = ['lantern-terrace', 'shutter-street'];
const Y = 250.1, GANG = 'lantern-terrace.coats', DEG = Math.PI / 180, WEST = -90 * DEG;
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
async function goes(w, what, way) {
  for (const [x, z] of way) { await w.e.walk(x, z, 1, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 3 || Math.abs(q.y - Y) > .6) { w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const use = async (w, what) => { const v = await w.is(); w.check(what, !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(1800); } };
export default [
  ['round', 300, async (w) => {
    if (!(await w.arrives('dragon-gate/stop'))) return;
    await goes(w, 'from the travel stop through the gate in the south-west onto the terrace', [[-4, 90], [-4, 97.4], [-11.55, 100.4], [-11.55, 126.8], [-11.5, 143], [-20, 150], [-30.6, 150], [-32.3, 153], [-35, 160], [-37, 170]]);
    await goes(w, 'down the terrace to the sea, and along it to the shut stalls', [[-38.5, 190], [-38.5, 210], [-38.5, 230], [-38.5, 246.8], [-22, 247.2], [-3, 247.6]]);
    await goes(w, 'up their street, and by the cross street and the hall back to the terrace', [[1, 240], [1, 236], [1, 200], [1, 176], [1, 165.4], [-11, 165.4], [-19.8, 165.4], [-27.6, 165.9], [-34.4, 163]]);
  }],
  ['gang', 240, async (w) => {
    await w.arrives('dragon-gate/stop'); await w.put([-19.8, Y, 200], w.SOUTH, 1500); const paid = () => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), had = await paid();
    for (let i = 0; i < 3 && (await paid()) === had; i++) { await w.until((q) => q.men, 60, GANG); if (!(await w.gang(GANG, [-19.8, Y, 206], w.SOUTH, { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid()) > had, w.text(await w.is()));
  }],
  ['tea', 150, async (w) => {
    await w.arrives('dragon-gate/stop'); await w.put([-34.5, Y, 172], w.SOUTH, 2500); await w.e.walk(-31.2, 169.9, .7, 12, { flat: true }); await use(w, 'the two cups are to be had');
    await w.e.walk(-37, 176, 1, 12, { flat: true }); await w.e.walk(-39.6, 196.4, .8, 16, { flat: true }); await use(w, 'and he takes them');
  }],
  ['leaps', 200, async (w) => { await w.arrives('dragon-gate/stop'); for (const [what, x, z, way] of [['the rail over the gorge', -42, 205, WEST], ['its corner in the south', -44, 247.6, WEST], ['the rail over the sea', -30, 248.2, 0], ['where the rim bends', -40.2, 181, WEST], ['the rail by the gate', -36.4, 157, WEST]]) if (w.left() > 9) await w.leaps(what, [x, Y, z], way, Y - 1); }],
];
