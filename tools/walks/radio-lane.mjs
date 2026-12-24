// The radio repairers' lane and the eastern terrace, by keys: from the travel stop through the gate in the square's south-east, down the terrace to the sea and round by
// the shut stalls and the cross street back to it; the gang on the terrace; and leaps at the rail, at each of its corners. As a newcomer is: on the first level.
export const save = 'square', as = { level: 1, coins: 0 }, opens = ['radio-lane', 'shutter-street'];
const Y = 250.1, GANG = 'radio-lane.wires', DEG = Math.PI / 180, EAST = 90 * DEG;
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
async function goes(w, what, way) {
  for (const [x, z] of way) { await w.e.walk(x, z, 1, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 3 || Math.abs(q.y - Y) > .6) { w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
export default [
  ['round', 300, async (w) => {
    if (!(await w.arrives('dragon-gate/stop'))) return;
    await goes(w, 'from the travel stop through the gate in the south-east onto the terrace', [[-4, 90], [-4, 97.4], [-11.55, 100.4], [-11.55, 126.8], [-11.5, 143], [1, 148.5], [18, 148.5], [31.6, 151], [35.2, 154.6], [36, 158], [37.4, 166]]);
    await goes(w, 'down the terrace to the sea, and along it to the shut stalls', [[38.4, 178], [39.2, 190], [39.2, 210], [39.2, 230], [39.6, 247], [22, 248.2], [4, 247.8]]);
    await goes(w, 'up their street, by the cross street into the lane, and through the yard back to the terrace', [[1, 240], [1, 236], [1, 200], [1, 176], [1, 165.4], [13, 165.4], [21.8, 165.4], [21.8, 184], [21.8, 203.8], [31, 203.8], [38.5, 203.8]]);
  }],
  ['gang', 240, async (w) => {
    await w.arrives('dragon-gate/stop'); await w.put([39.2, Y, 193], w.SOUTH, 1500); const paid = () => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0), had = await paid();
    for (let i = 0; i < 3 && (await paid()) === had; i++) { await w.until((q) => q.men, 60, GANG); if (!(await w.gang(GANG, [39.2, Y, 199], w.SOUTH, { pays: false }))) return; await w.wait(3000); }
    w.check('the contract is paid', (await paid()) > had, w.text(await w.is()));
  }],
  ['leaps', 200, async (w) => { await w.arrives('dragon-gate/stop'); for (const [what, x, z, way] of [['the rail towards the tower', 42, 205, EAST], ['its corner in the south', 44, 247.6, EAST], ['the rail over the sea', 28, 248.2, 0], ['where the rim bends', 40.2, 181, EAST], ['the rail by the bridge', 36.4, 157.6, EAST]]) if (w.left() > 9) await w.leaps(what, [x, Y, z], way, Y - 1); }],
];
