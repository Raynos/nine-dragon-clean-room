// The Drowned Market and Sparrow Town on foot, by somebody who has just begun: from the market's ring over its bridge and the wall stair's head into Sparrow Town's street and back;
// from there down the whole stairwell to the bank, out by its gate and through the lane round the Drum to its northern end, and all the way back up.
export const opens = ['market-bank', 'sparrow-town-steps', 'sparrow-town-below'];
const D = 'drowned-market', RING = 103.05, FLOOR = 64;
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** by the W key from corner to corner; he is given his life back at each, for it is the way that is asked about and not the fights on it */
const go = async (w, what, way, tall = 1.6) => {
  for (const [i, [x, y, z, near = .7]] of way.entries()) {
    await heals(w); await w.e.walk(x, z, near, 12, { flat: true }); const v = await w.is();
    if (Math.hypot(v.x - x, v.z - z) > near + .7 || Math.abs(v.y - y) > tall || v.hp <= 0) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${x}, ${y}, ${z}; is ${w.text(v)}`);
  } return w.check(what, true, w.text(await w.is()));
};
const back = (way) => way.slice(0, -1).reverse();
/** from the ring's stop over the bridge to the gate and into the first street */
const RINGS = [[147, RING, 145.2], [158, RING, 144], [170, 103, 145.2], [184.5, 103, 146.2], [193, 103.5, 146], [196.3, 104, 148], [196.2, 104, 152], [197.5, 104, 156], [197.4, 104, 158.8], [194.7, 104, 162.4], [192.6, 104, 166.2], [190.5, 104, 170], [190.6, 104, 176], [189.8, 104, 183], [189.2, 103.1, 188], [190.3, 103.1, 192.4]];
/** the stairwell from the upper landing to the lower one, and on to the bank */
const E = (y) => [[199.2, y, 178.7, .6], [199.2, y, 180.9, .6], [197.9, y, 181.3]], W = (y) => [[194, y, 181, .6], [193.9, y, 178.6, .6]];
const WELL = [[189.6, 104, 183], [193, 104, 178.6], ...E(100.7), ...W(97.3), ...E(94), ...W(90.7), ...E(87.3), ...W(84), ...E(80.7), ...W(77.3), ...E(74), ...W(70.7), ...E(67.3), [192.4, FLOOR, 181.4], [189.4, FLOOR, 181]];
/** the lane, from the bank's gate to the gate in the north */
const LANE = [[186, FLOOR, 181], [181, FLOOR, 180], [181, FLOOR, 163], [170, FLOOR, 160], [168.4, FLOOR, 142], [164, FLOOR, 121], [150, FLOOR, 101], [150, FLOOR, 84], [148, FLOOR, 75.6], [133.4, FLOOR, 74.6], [128.2, FLOOR, 70.6], [128.2, FLOOR, 48]];

export default [
  ['bridge', 260, async (w) => { if (!(await w.arrives(`${D}/stop`))) return; await w.wait(1500); if (await go(w, 'from the ring over the bridge into Sparrow Town', RINGS)) await go(w, 'and back to the ring', back(RINGS)); }],
  ['down', 200, async (w) => { await w.put([189.6, 104.05, 183], Math.PI, 3000); await go(w, 'down the stairwell to the bank', WELL.slice(1), 2); }],
  ['lane', 200, async (w) => {
    await w.put([189.4, FLOOR + .05, 181], -Math.PI / 2, 2500); if (!(await go(w, 'from the bank through the lane to its northern end', LANE))) return;
    await w.p.keyboard.down('KeyW'); await w.wait(2500); await w.p.keyboard.up('KeyW'); const v = await w.is(); w.check('the northern gate holds him, and he is not set back', (v.x - 128.44) * .656 + (v.z - 43.73) * .755 > 0 && (v.x - 133.45) * .792 - (v.z - 42.4) * .61 < 0 && v.z < 48.5 && Math.abs(v.y - FLOOR) < .6, w.text(v));
    await go(w, 'and back to the bank', [...back(LANE), [189.4, FLOOR, 181]]);
  }],
  ['up', 200, async (w) => { await w.put([189.4, FLOOR + .05, 181], Math.PI / 2, 2500); await go(w, 'from the bank up to Sparrow Town\'s first street', [...back(WELL), [189.2, 103.1, 188], [190.3, 103.1, 192.4]], 2); }],
  ['again', 120, async (w) => { await w.put([189.4, FLOOR + .05, 181], Math.PI / 2, 2500); await w.again('the bank'); }],
];
