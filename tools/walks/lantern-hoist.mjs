// The hoist to the lanterns by keys: from the round tower's last gallery through the arch and over its bridge, into the cage, 86 m up, out on the boards to the Lantern Terrace; and all the way back down to the
// gallery; the find on the platform; a leap over the rail of the boards; and the page opened again on the platform.
export const save = 'after-mission-6', as = { level: 11, coins: 600 }, opens = ['round-tower', 'lantern-hoist'];
export const reads = [['src/districts/round-tower/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true'], ['src/districts/lantern-hoist/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const RAD = Math.PI / 180, LOW = 164.02, HIGH = 250.12, X = -49.2, Z = 155.3, MID = 155.4, ring = (deg, r) => [-126 + Math.sin(deg * RAD) * r, 122 + Math.cos(deg * RAD) * r], over = (x, z) => { const a = -22 * RAD; return [-73.9 + Math.cos(a) * x + Math.sin(a) * z, 143.5 - Math.sin(a) * x + Math.cos(a) * z]; };
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2) }; });
async function goes(w, what, way, y) { for (const [x, z, near = .8] of way) { await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 2 || Math.abs(q.y - y) > .8) return w.check(what, false, `on the way to ${x.toFixed(1)}, ${z.toFixed(1)}: ${JSON.stringify(q)}`); } return w.check(what, true, JSON.stringify(await here(w))); }
const rides = async (w, y, what) => { const from = Date.now(), v = await w.until((q) => Math.abs(q.y - y) < .3, 60); await w.wait(1500); return w.check(what, Math.abs(v.y - y) < .4, `${w.text(v)}, ${((Date.now() - from) / 1000).toFixed(0)} s`); };
/** beside the painted beans: from the gallery to the cage */ const BRIDGE = [ring(67.5, 22.8), ring(69.5, 28), ring(69, 33), over(-21, -1.2), over(-12, -1.6), over(-3, -1.6), over(6, -1.6), over(15, -1.6), over(22.5, -1.2), [X - 3, Z, .5]];
export default [
  ['up', 220, async (w) => {
    if (!(await w.arrives('foundry-homes/stop'))) return; await w.put([ring(60, 22.8)[0], 164.1, ring(60, 22.8)[1]], 60 * RAD, 2500); if (!(await goes(w, 'from the last gallery through the arch and over the bridge to the hoist', BRIDGE, 164))) return; await w.wait(9000);
    if (!(await goes(w, 'into the cage', [[X, Z, .5]], LOW))) return; if (!(await rides(w, HIGH, 'it takes him up to the lanterns'))) return; await goes(w, 'out over the boards to the terrace', [[-46.4, MID, .6], [-41, MID, .6], [-36.6, MID, .6], [-34.4, 157.4]], HIGH);
  }],
  ['down', 220, async (w) => {
    await goes(w, 'and back on the boards', [[-36.6, MID, .6], [-41, MID, .6], [-46, MID, .5]], HIGH); await w.wait(9000); if (!(await goes(w, 'into the cage', [[X, Z, .5]], HIGH))) return; if (!(await rides(w, LOW, 'it takes him down to the bridge'))) return;
    await goes(w, 'over the bridge into the tower again', [...BRIDGE].reverse(), 164);
  }],
  ['waits', 120, async (w) => { await w.put([-36.6, HIGH + .05, MID], -Math.PI / 2, 1500); await goes(w, 'to the empty landing above', [[-46, MID, .5]], HIGH); await w.wait(12_000); await goes(w, 'the cage has come up for him by itself', [[X, Z, .5]], HIGH); await rides(w, LOW, 'and takes him down'); }],
  ['find', 60, async (w) => { const [x, z] = over(30.2, -2); await w.find([x, 164.05, z], -60 * RAD, 'suitcase on the platform'); }],
  ['leaps', 120, async (w) => {
    await w.put([-41, HIGH + .05, MID], 0, 1500); await w.p.keyboard.down('KeyW'); await w.wait(150); for (let i = 0; i < 3; i++) { await w.key('Space', 60); await w.wait(360); } await w.p.keyboard.up('KeyW');
    let still = 0, low = 1e9, last = await w.is(), jump = 0; const end = Date.now() + 90_000; while (still < 10 && Date.now() < end) { await w.wait(100); const v = await w.is(); low = Math.min(low, v.hp); jump = Math.max(jump, Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z)); still = Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z) < .02 ? still + 1 : 0; last = v; }
    w.check('over the rail of the boards: down, alive, not set back', still >= 10 && low > 0 && last.y < 245 && jump < 12, `${w.text(last)}, longest step ${jump.toFixed(1)} m, lowest health ${low}`);
  }],
  ['again', 90, async (w) => { const [x, z] = over(23.4, -1.6); await w.put([x, LOW + .05, z], 0, 1500); await w.again('on the platform'); }],
];
