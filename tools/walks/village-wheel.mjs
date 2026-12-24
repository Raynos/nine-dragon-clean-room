// D16's great wheel by keys: from the Hanging Village's travel stop along its first row to the basket at the end, up to the cliff's lip, over the planks and out on the city's own terrace, and all the way
// back; then the basket called from both ends, runs and leaps at the planks' edges, the hidden things, and the page opened again up there.
export const save = 'after-mission-6', as = { level: 14, coins: 300 }, sets = [['src/districts/village-wheel/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const LOW = 333.47, HIGH = 400.11, IN = [-174.3, -91];
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2) }; });
async function goes(w, what, way, Y) {
  for (const [x, z, near = .8] of way) { await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 2.2 || Math.abs(q.y - Y) > .8) { w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const rides = async (w, up) => { const from = Date.now(); let v = await w.until((q) => (up ? q.y > HIGH - .3 : q.y < LOW + .5), 60); await w.wait(1400); v = await w.is(); w.check(up ? 'it takes him up to the lip' : 'it takes him down to the first row', Math.abs(v.y - (up ? HIGH : LOW)) < .4, `${w.text(v)}, ${((Date.now() - from) / 1000).toFixed(0)} s by the wall clock`); };
/** the first row from the travel stop to its end, and the planks from the basket to where the city's terrace goes on */
const ROW = [[-174.6, -122], [-174.4, -116], [-174.4, -110], [-174.9, -104], [-175.3, -98.6, .6], [-176.7, -94, .5], [-177.4, -91, .5]], LIP = [[-177.6, -91, .5], [-181.4, -90.2], [-184.6, -89.2], [-189.6, -88.8]];
const calls = async (w, up) => { await w.wait(9000); if (await goes(w, `it has come for him ${up ? 'above' : 'below'}, and he steps in`, [[...IN, .4]], up ? HIGH : LOW)) await rides(w, !up); };
export default [
  ['up', 260, async (w) => { if (!(await w.arrives('hanging-village/stop'))) return; if (!(await goes(w, 'from the travel stop along the first row to the basket', ROW, LOW))) return; await calls(w, false); await goes(w, 'out on the planks, under the wheel\'s stays and on to the terrace', LIP, HIGH); }],
  ['down', 220, async (w) => { await w.put([-189.6, HIGH, -88.8], Math.PI / 2, 1200); if (!(await goes(w, 'back over the planks to the basket', [...LIP].reverse(), HIGH))) return; await calls(w, true); await goes(w, 'and along the first row to the travel stop', [...ROW].reverse(), LOW); }],
  ['edges', 200, async (w) => {
    for (const [what, x, z, turn, Y] of [['the south-east corner', -177, -88.4, 45, HIGH], ['the north-east corner', -177, -93.6, 135, HIGH], ['the north rail', -181, -93.6, 180, HIGH], ['the south rail', -181.4, -88.4, 0, HIGH], ['the end of the first row', -177.4, -91.4, 90, LOW]]) {
      await w.put([x, Y, z], turn * Math.PI / 180, 700); await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(500); await w.p.keyboard.press('Space'); await w.wait(400); await w.p.keyboard.press('Space'); await w.wait(1500); await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(900); const v = await w.is();
      w.check(`he leaps at ${what} and stands there still`, (Math.abs(v.y - Y) < 1.6 || (v.x > -176 && Math.abs(v.z + 91) < 1.5)) && v.hp > 0, w.text(v));
    }
  }],
  ['finds', 100, async (w) => { for (const [what, x, z, turn] of [['bundle by the stay', -189.2, -90.6, -90], ['satchel in the corner', -177.3, -93.9, 135]]) await w.find([x, HIGH, z], turn * Math.PI / 180, what); }],
  ['again', 90, async (w) => { await w.put([-181, HIGH, -90.4], Math.PI / 2, 1500); await w.again('at the wheel'); }],
];
