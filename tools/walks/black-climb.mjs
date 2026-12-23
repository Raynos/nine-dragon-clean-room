// On foot from the Black Streets up to The Foundry's deck and back, by keys alone: the well at the eighth arch, four rows up on the city's flights, then five of
// our own under the lid and out through the paving. Then leaps at the railings of the landings that hang there. For this walk both ends stand open.
export const save = 'after-mission-6', as = { level: 10, coins: 600 };
export const reads = [['src/districts/black-streets/climb.ts', 'CLIMB: boolean = false', 'CLIMB: boolean = true'], ['src/districts/foundry/stair.ts', '= { open: false }', '= { open: true }']];
/** the street, and the deck */ const Y = 18.05, DECK = 65;

/** by the W key from point to point, corrected as he goes; false where he gets stuck */
const goes = async (w, points) => {
  let v = await w.is(); for (const [x, z] of points) {
    const far = () => Math.hypot(x - v.x, z - v.z), looks = () => w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(v.x - x, v.z - z)); await looks(); await w.p.keyboard.down('KeyW');
    for (const end = Date.now() + 12000; Date.now() < end && far() > .45;) { await w.wait(34); v = await w.is(); await looks(); }
    await w.p.keyboard.up('KeyW'); await w.wait(120); v = await w.is(); if (far() > 1.3) { w.say('   stuck on the way to ' + x + ', ' + z + ':', w.text(v)); return false; }
  } return true;
};
/** one row of the well, up; and the flights under the lid */
const ROUND = [[-54.55, 109], [-54.55, 115.7], [-56, 115.7], [-56, 108.8]], TOP = [[-54.55, 109], [-54.55, 115.8], [-56, 115.7], [-56.2, 112], [-62.3, 112.05], [-62.4, 114.5], [-56.7, 114.6], [-56.6, 109.6]], back = (way) => [...way].reverse();
const at = (v, y) => Math.abs(v.y - y) < .4;

export default [
  ['arrive', 150, (w) => w.arrives('black-streets/stop')],
  ['up', 150, async (w) => {
    await w.put([-52.2, Y, 108.2], w.WEST, 1200); await goes(w, [[-54.6, 108.4]]); let v;
    for (const y of [26, 32, 39, 45, 51]) { await goes(w, ROUND); v = await w.is(); if (!w.check('he stands on the landing at y ' + y, at(v, y), w.text(v))) return false; }
    await goes(w, TOP); v = await w.is(); return w.check('he steps out on the deck of The Foundry', at(v, DECK) && v.z < 111, w.text(v));
  }],
  ['down', 150, async (w) => {
    await w.put([-56.6, DECK + .05, 108.6], 0, 1500); await goes(w, back(TOP)); let v = await w.is(); if (!w.check('down again he stands at y 51', at(v, 51), w.text(v))) return false;
    for (const y of [45, 39, 32, 26, 18]) { await goes(w, back(ROUND)); v = await w.is(); if (!w.check('and at y ' + y, at(v, y), w.text(v))) return false; }
    await goes(w, [[-54.6, 108.4], [-52.2, 108.2]]); v = await w.is(); return w.check('and he is in the street', at(v, Y) && v.x > -53.5, w.text(v));
  }],
  ['leaps', 90, async (w) => {
    for (const [what, x, y, z, facing] of [['the first turn', -55, 54.65, 115.8, 0], ['the first turn, to the river', -55, 54.65, 115.8, Math.PI / 2], ['the second landing', -56.3, 56.45, 111.9, Math.PI], ['the third', -62.4, 59.75, 113, -Math.PI / 2], ['the last turn', -56.6, 63.05, 114.6, 0]]) await w.leaps(what, [x, y, z], facing, y - 9);
  }],
];
