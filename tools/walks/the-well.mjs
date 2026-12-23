// The Well, for somebody of level 5: he comes by the travel stop, rides the porters' hoist up to the terrace and down again, and goes over the crooked bridge
// and the gangway on to the lift's platform. Then noodles, the toll men with their contract, and the page closed and opened again.
export const save = 'after-mission-6', as = { level: 5, coins: 300 };
/** the street, and the terrace over it */ const Y = 211.05, TOP = 216.41;
/** the middle of the hoist, and the place before it, below and above (on the foot of a strut); and the free street, 2.5 m from any foot */ const HOIST = [-9.51, 37.22], BEFORE = [-12.3, 35.6], STREET = [-15.4, 36.2];

export default [
  ['arrive', 150, (w) => w.arrives('the-well/stop')],
  ['hoist', 90, async (w) => {
    await w.put([-14.6, Y, 34.4], 1.03); await w.e.walk(...BEFORE, 0.5, 10); await w.e.walk(...HOIST, 0.35, 10); await w.e.free(); let v = await w.until((q) => q.y > TOP - 0.15, 15); w.check('it takes him up', v.y > TOP - 0.15, w.text(v)); await w.wait(700);
    await w.e.walk(...BEFORE, 0.5, 8); await w.e.free(); await w.wait(1500); v = await w.is(); w.check('he stands on the terrace', Math.abs(v.y - TOP) < 0.2 && Math.hypot(v.x - HOIST[0], v.z - HOIST[1]) > 2, w.text(v));
    await w.e.walk(...HOIST, 0.35, 10); await w.e.free(); v = await w.until((q) => q.y < Y + 0.3, 20); w.check('it takes him down', v.y < Y + 0.3, w.text(v)); await w.wait(700); await w.e.walk(...BEFORE, 0.6, 8); await w.e.walk(...STREET, 0.5, 8); await w.e.free(); await w.wait(400); v = await w.is(); w.check('he steps out on the street', v.y < Y + 0.1 && Math.hypot(v.x - HOIST[0], v.z - HOIST[1]) > 2, w.text(v));
  }],
  ['terrace', 90, async (w) => { await w.put([-14.6, 216.5, 34.4], w.WEST); await w.again('on the terrace'); }],
  ['gangway', 60, async (w) => {
    await w.put([9.5, Y, 20.5], w.WEST); await w.e.walk(1, 20.2, 0.6, 10); await w.e.walk(-4.4, 15.7, 0.5, 10); await w.e.walk(-2.6, 13.7, 0.6, 10); await w.e.walk(1.4, 7.4, 0.8, 12); await w.e.free(); await w.wait(400);
    const v = await w.is(); w.check('the gangway is open: he walks over it on to the platform', Math.hypot(v.x - 1.4, v.z - 7.4) < 1.6 && Math.abs(v.y - Y) < 0.3, w.text(v));
  }],
  ['noodles', 25, async (w) => { const m = await w.p.evaluate(() => { const { at, facing } = window.one.game.marks['the-well/noodles']; return { at: [at.x, at.y, at.z], facing }; }); await w.counter(m.at, m.facing, 'noodle counter'); }],
  ['gang', 130, (w) => w.gang('the-well.toll', [-33.2, Y, 17.4], -2.77, { men: 3 })],
  ['street', 90, (w) => w.again('at the toll pole')],
];
