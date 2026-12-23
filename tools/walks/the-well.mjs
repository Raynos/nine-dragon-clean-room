// The Well, for somebody of level 5: he comes by the travel stop, rides the porters' hoist up to the terrace and down again, and goes over the crooked bridge
// to the shut gate before the lift's platform, where no leap takes him past. Then noodles, the toll men with their contract, and the page closed and opened again.
export const save = 'after-mission-6', as = { level: 5, coins: 300 };
/** the street, and the terrace over it */ const Y = 211.05, TOP = 216.41;
/** the middle of the hoist, and the place before it, below and above */ const HOIST = [-9.51, 37.22], BEFORE = [-12.3, 35.6];

export default [
  ['arrive', 150, (w) => w.arrives('the-well/stop')],
  ['hoist', 90, async (w) => {
    await w.put([-14.6, Y, 34.4], 1.03); await w.e.walk(...BEFORE, 0.5, 10); await w.e.walk(...HOIST, 0.35, 10); await w.e.free(); let v = await w.until((q) => q.y > TOP - 0.15, 15); w.check('it takes him up', v.y > TOP - 0.15, w.text(v)); await w.wait(700);
    await w.e.walk(...BEFORE, 0.5, 8); await w.e.free(); await w.wait(1500); v = await w.is(); w.check('he stands on the terrace', Math.abs(v.y - TOP) < 0.2 && Math.hypot(v.x - HOIST[0], v.z - HOIST[1]) > 2, w.text(v));
    await w.e.walk(...HOIST, 0.35, 10); await w.e.free(); v = await w.until((q) => q.y < Y + 0.3, 20); w.check('it takes him down', v.y < Y + 0.3, w.text(v)); await w.wait(700); await w.e.walk(...BEFORE, 0.5, 8); await w.e.free(); v = await w.is(); w.check('he steps out on the street', v.y < Y + 0.1 && Math.hypot(v.x - HOIST[0], v.z - HOIST[1]) > 2, w.text(v));
  }],
  ['terrace', 90, async (w) => { await w.put([-14.6, 216.5, 34.4], w.WEST); await w.again('on the terrace'); }],
  ['gate', 60, async (w) => {
    await w.put([9.5, Y, 20.5], w.WEST); await w.e.walk(1, 20.2, 0.6, 10); await w.e.walk(-4.4, 15.7, 0.5, 10); await w.e.free(); const z = await w.is(); w.check('he stands before the gate', Math.hypot(z.x + 4.4, z.z - 15.7) < 1.2 && Math.abs(z.y - Y) < 0.3, w.text(z));
    const a = Math.atan2(-(2 - z.x), -(4 - z.z)) - (await w.e.see()).yaw; await w.e.turn(Math.atan2(Math.sin(a), Math.cos(a))); let low = Infinity, near = Infinity;
    await w.p.keyboard.down('KeyW'); for (let i = 0; i < 28; i++) { await w.key('Space', 70); await w.wait(180); const v = await w.is(); low = Math.min(low, v.y); near = Math.min(near, Math.hypot(v.x - 2, v.z - 4)); } await w.p.keyboard.up('KeyW'); await w.wait(800);
    const v = await w.is(); w.check('the gate holds him, and he stays on the bridge', low > Y - 0.5 && near > 11 && v.hp > 0, `${w.text(v)}, lowest ${low.toFixed(1)}, at the nearest ${near.toFixed(1)} m from the platform's middle`);
  }],
  ['noodles', 25, async (w) => { const m = await w.p.evaluate(() => { const { at, facing } = window.one.game.marks['the-well/noodles']; return { at: [at.x, at.y, at.z], facing }; }); await w.counter(m.at, m.facing, 'noodle counter'); }],
  ['gang', 130, (w) => w.gang('the-well.toll', [-33.2, Y, 17.4], -2.77, { men: 3 })],
  ['street', 90, (w) => w.again('at the toll pole')],
];
