// The wash house from the street above the Black Streets, by keys: in at its door, the page closed and opened again inside, and out again to the same door.
// For this walk the door stands open.
export const save = 'after-mission-6', as = { level: 10, coins: 600 }, reads = [['src/districts/black-streets/zone.ts', 'WASH: boolean = false', 'WASH: boolean = true']];
/** the street above */ const Y = 26.05, DOOR = [-50.99, Y, 131.64];

export default [
  ['arrive', 150, (w) => w.arrives('black-streets/stop')],
  ['in', 90, async (w) => {
    await w.put(DOOR, w.EAST, 1500); let v = await w.until((q) => /wash house/.test(q.use ?? ''), 8); if (!w.check('the door offers the wash house', /wash house/.test(v.use ?? ''), w.text(v))) return false;
    await w.key('KeyE'); v = await w.until((q) => q.ready && q.y !== undefined && Math.abs(q.y - Y) > 5, 40); await w.wait(1500); v = await w.is(); return w.check('he stands inside', Math.abs(v.y) < 3 && Math.hypot(v.x, v.z) < 30, w.text(v));
  }],
  ['again', 90, (w) => w.again('in the wash house')],
  ['out', 90, async (w) => {
    await w.put([0, 0.05, 0.9], Math.PI, 1200); let v = await w.until((q) => /street/.test(q.use ?? ''), 8); if (!w.check('the door offers the street', /street/.test(v.use ?? ''), w.text(v))) return false;
    await w.key('KeyE'); v = await w.until((q) => q.ready && Math.abs(q.y - Y) < 1, 60); await w.wait(1500); v = await w.is(); return w.check('he stands before the door in the street above', Math.abs(v.y - Y) < .3 && Math.hypot(v.x - DOOR[0], v.z - DOOR[2]) < 3, w.text(v));
  }],
];
