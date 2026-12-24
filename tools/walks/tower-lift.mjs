// The two ways up out of the round hall by keys: into the lift and through the whole tower to The Well's first street, 207 m, and down again; then the winding stair's 300 steps, over the rim, through the
// gate in the tower's wall to Riverside's street, and all the way back; what is hidden on the rim; and the page opened again up there.
import { goes } from './round-hall.mjs';
export const save = 'after-mission-6', as = { level: 12, coins: 600 };
export const reads = [['src/districts/round-hall/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true'], ['src/districts/tower-lift/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const Y = 4.16, RIM = 64.14, STREET = 211.06, RAD = Math.PI / 180, LOOKS = -56, FOOT = [-4.2, 7.1], HEAD = [2 + Math.sin(LOOKS * RAD) * 26, 4 + Math.cos(LOOKS * RAD) * 26];
const on = (deg, r) => [2 + Math.sin(deg * RAD) * r, 4 + Math.cos(deg * RAD) * r], p = (deg, r, y) => { const [x, z] = on(deg, r); return [x, y, z]; }, out = ([x, z], r, y, near = .5) => [x + Math.sin(LOOKS * RAD) * r, y, z + Math.cos(LOOKS * RAD) * r, near];
const rides = async (w, y, what) => { const from = Date.now(), v = await w.until((q) => Math.abs(q.y - y) < .3, 70); await w.wait(1500); return w.check(what, Math.abs(v.y - y) < .4, `${w.text(v)}, ${((Date.now() - from) / 1000).toFixed(0)} s`); };
/** the stair: its foot at 515.6 degrees, its head at -127; every 20 degrees a mark, at the height it has there */
const FROM = 515.6, TO = -127, stairs = Array.from({ length: 33 }, (_, i) => FROM - (i + .5) * (FROM - TO) / 33).map((deg) => p(deg, 10.7, 4.14 + (FROM - deg) / (FROM - TO) * 60));
const HALL = [p(168, 15, Y), p(164, 11.4, Y)], OVER = [p(-129, 10.7, RIM), p(-135, 11.4, RIM), p(-135, 16, RIM), p(-138, 24, RIM), p(-140.6, 34, RIM), p(-140.6, 44, RIM), p(-140.6, 52, RIM)];
export default [
  ['up', 200, async (w) => {
    if (!(await w.arrives('first-station/stop'))) return; await w.put(out(FOOT, 6, Y + .1).slice(0, 3), 0, 3000); if (!(await goes(w, 'from the hall into the cage', [out(FOOT, 3, Y), [FOOT[0], Y, FOOT[1], .5]]))) return;
    if (!(await rides(w, STREET, 'it takes him up through the tower'))) return; await goes(w, 'over the gangway into The Well\'s street, and along it', [out(HEAD, 3, STREET), p(LOOKS, 34.4, STREET), p(-50, 36, STREET), p(LOOKS, 34.4, STREET)]);
  }],
  ['down', 160, async (w) => { if (!(await goes(w, 'back over the gangway into the cage', [out(HEAD, 3, STREET), [HEAD[0], STREET, HEAD[1], .5]]))) return; await rides(w, Y, 'it takes him down to the hall'); await goes(w, 'and out', [out(FOOT, 4, Y)]); }],
  ['stair', 260, async (w) => {
    await w.put(p(172, 16, Y + .1), 0, 3000); if (!(await goes(w, 'up all 300 steps', [...HALL, ...stairs]))) return; await goes(w, 'over the bridge and the rim and through the gate', OVER);
  }],
  // (out of the gate, between two houses, through the gap in the fence of the river bank, some way along it to both sides, and back in)
  ['riverside', 200, async (w) => {
    const PASSAGE = [p(-140.6, 52, RIM), [-37, 64, -36.2], [-41.4, 64, -33.2], [-45.4, 64, -32.9], [-51.4, 64, -32.8], [-54.5, 64, -31]], BACK = [...PASSAGE].reverse();
    await w.put(p(-138, 26, RIM + .1), 0, 3000); if (!(await goes(w, 'over the rim, out of the gate and by the passage to the river bank', [...OVER.slice(4), ...PASSAGE]))) return;
    await goes(w, 'along the bank to the north and to the south', [[-52.9, 64, -45], [-54.5, 64, -31], [-52, 64, -14], [-54.5, 64, -31]]); await goes(w, 'back through the passage and the gate onto the rim', [...BACK, ...[...OVER.slice(3)].reverse()]);
  }],
  ['home', 260, async (w) => { await w.put(p(-140.6, 52, RIM + .1), 0, 3000); await goes(w, 'back through the gate and down all the steps', [...[...OVER].reverse(), ...[...stairs].reverse(), ...[...HALL].reverse()]); }],
  ['finds', 60, async (w) => { await w.find(p(-141.6, 10.4, RIM + .05), 0, 'satchel at the stair\'s head'); await w.find(p(-145.2, 45.3, RIM + .05), -145 * RAD, 'bundle beside the gate'); }],
  // (no unseen wall over the rails: whoever leaps comes down alive by his umbrella)
  ['leaps', 200, async (w) => {
    for (const [what, at, facing] of [['the stair, half way up', p(-135 + 360, 10.7, 4.14 + (FROM - 225) / (FROM - TO) * 60 + .3), 225 * RAD], ['the gangway of the lift', p(LOOKS, 31, STREET + .1), 34 * RAD]]) {
      await w.put(at, facing, 1500); const a = await w.is(); await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(150); for (let i = 0; i < 3; i++) { await w.key('Space', 60); await w.wait(360); } await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft');
      let still = 0, low = 1e9, last = await w.is(), jump = 0; const end = Date.now() + 90_000; while (still < 10 && Date.now() < end) { await w.wait(100); const v = await w.is(); low = Math.min(low, v.hp); jump = Math.max(jump, Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z)); still = Math.abs(v.y - last.y) < .02 ? still + 1 : 0; last = v; }
      w.check(`over ${what}: down, alive, not set back`, still >= 10 && low > 0 && jump < 12 && last.y < a.y - 8, `from ${a.y.toFixed(1)} to ${w.text(last)}, longest step ${jump.toFixed(1)} m, lowest health ${low}`);
    }
  }],
  ['again', 90, async (w) => { await w.put(p(-138, 26, RIM + .1), 0, 1500); await w.again('on the rim'); }],
];
