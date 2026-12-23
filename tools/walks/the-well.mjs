// The Well, for somebody of level 5: he comes by the travel stop, rides the porters' hoist up to the terrace and down again, and goes over the crooked bridge
// to the shut gate before the lift's platform, where no leap takes him past. Then noodles, the toll men with their contract, and the page closed and opened again.
export const save = 'after-mission-6', as = { level: 5, coins: 300 };
/** the street, and the terrace over it */ const Y = 211.05, TOP = 216.41;
/** the middle of the hoist, and the place before it, below and above (on the foot of a strut); and the free street, 2.5 m from any foot */ const HOIST = [-9.51, 37.22], BEFORE = [-12.3, 35.6], STREET = [-15.4, 36.2];
/** the shut gate, and a point straight behind it: he has to look there, or his leaps prove nothing */ const GATE = [-3.19, 15.19], BEHIND = [2, 10];
const look = async (w, x, z) => { let a = 9; for (let i = 0; i < 80 && Math.abs(a) > 0.04; i++) { const s = await w.e.see(); a = Math.atan2(-(x - s.x), -(z - s.z)) - s.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); await w.e.turn(a); await w.wait(20); } return Math.abs(a); };

export default [
  ['arrive', 150, (w) => w.arrives('the-well/stop')],
  ['hoist', 90, async (w) => {
    await w.put([-14.6, Y, 34.4], 1.03); await w.e.walk(...BEFORE, 0.5, 10); await w.e.walk(...HOIST, 0.35, 10); await w.e.free(); let v = await w.until((q) => q.y > TOP - 0.15, 15); w.check('it takes him up', v.y > TOP - 0.15, w.text(v)); await w.wait(700);
    await w.e.walk(...BEFORE, 0.5, 8); await w.e.free(); await w.wait(1500); v = await w.is(); w.check('he stands on the terrace', Math.abs(v.y - TOP) < 0.2 && Math.hypot(v.x - HOIST[0], v.z - HOIST[1]) > 2, w.text(v));
    await w.e.walk(...HOIST, 0.35, 10); await w.e.free(); v = await w.until((q) => q.y < Y + 0.3, 20); w.check('it takes him down', v.y < Y + 0.3, w.text(v)); await w.wait(700); await w.e.walk(...BEFORE, 0.6, 8); await w.e.walk(...STREET, 0.5, 8); await w.e.free(); await w.wait(400); v = await w.is(); w.check('he steps out on the street', v.y < Y + 0.1 && Math.hypot(v.x - HOIST[0], v.z - HOIST[1]) > 2, w.text(v));
  }],
  ['terrace', 90, async (w) => { await w.put([-14.6, 216.5, 34.4], w.WEST); await w.again('on the terrace'); }],
  ['gate', 60, async (w) => {
    await w.put([9.5, Y, 20.5], w.WEST); await w.e.walk(1, 20.2, 0.6, 10); await w.e.walk(-4.4, 15.7, 0.5, 10); await w.e.free(); const z = await w.is(); w.check('he stands before the gate', Math.hypot(z.x + 4.4, z.z - 15.7) < 1.2 && Math.abs(z.y - Y) < 0.3, w.text(z));
    w.check('he looks straight at it', (await look(w, ...BEHIND)) < 0.06, ''); let low = Infinity, near = Infinity;
    await w.p.keyboard.down('KeyW'); for (let i = 0; i < 28; i++) { await w.key('Space', 70); await w.wait(180); const v = await w.is(); low = Math.min(low, v.y); near = Math.min(near, Math.hypot(v.x - 2, v.z - 4)); } await w.p.keyboard.up('KeyW'); await w.wait(800);
    const v = await w.is(); w.check('the gate holds him: he leapt at it and still stands before it', low > Y - 0.5 && near > 11 && Math.hypot(v.x - GATE[0], v.z - GATE[1]) < 2.5 && v.hp > 0, `${w.text(v)}, lowest ${low.toFixed(1)}, at the nearest ${near.toFixed(1)} m from the platform's middle`);
  }],
  ['noodles', 25, async (w) => { const m = await w.p.evaluate(() => { const { at, facing } = window.one.game.marks['the-well/noodles']; return { at: [at.x, at.y, at.z], facing }; }); await w.counter(m.at, m.facing, 'noodle counter'); }],
  ['gang', 130, (w) => w.gang('the-well.toll', [-33.2, Y, 17.4], -2.77, { men: 3 })],
  ['street', 90, (w) => w.again('at the toll pole')],
];
