// The dyers' lift (W7) by keys: from the Dyers' Hall through the gap in its railing into the cage, 147 m down to the quay, along it, through the gate in the fence to Riverside's bank and through the
// workshop into the Foundry, and all the way back up into the hall; the bale thieves; what is hidden on the quay; a leap over the landing's rail; and the page opened again down there.
export const save = 'after-mission-6', as = { level: 9, coins: 300 };
export const reads = [['src/districts/gorge-lift/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const HIGH = 211.02, LOW = 64.02, X = -33.5, Z = 108.7;
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
async function goes(w, what, way, Y) {
  for (const [x, z, near = 1] of way) { await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 3 || Math.abs(q.y - Y) > .7) { w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const rides = async (w, y, what) => { const from = Date.now(), v = await w.until((q) => Math.abs(q.y - y) < .3, 60); await w.wait(1500); return w.check(what, Math.abs(v.y - y) < .4, `${w.text(v)}, ${((Date.now() - from) / 1000).toFixed(0)} s`); };
export default [
  ['down', 220, async (w) => {
    if (!(await w.arrives('dyers-hall/stop'))) return; await w.put([-20, HIGH + .05, 112], -Math.PI / 2, 2500);
    if (!(await goes(w, 'from the vats to the landing in the west', [[-24, 109.6], [-28, 108.8, .6], [-30.8, Z, .4]], HIGH))) return; await w.wait(12_000);
    if (!(await goes(w, 'it has come for him, and he steps in', [[X, Z, .5]], HIGH))) return; if (!(await rides(w, LOW, 'it takes him down through the gorge to the quay'))) return;
    await goes(w, 'out on the quay, to its northern end and back', [[-37.2, Z, .6], [-37.8, 104.6], [-37.4, 98], [-37.4, 93.6], [-37.8, 104.6]], LOW);
  }],
  ['bank', 160, async (w) => { await goes(w, 'through the gate in the fence to the river bank, and along it', [[-39.4, 105.5, .5], [-41.8, 105.5, .5], [-43.6, 104.4], [-45.7, 98], [-48.6, 88]], LOW); await goes(w, 'and back', [[-45.7, 98], [-43.6, 104.4], [-41.8, 105.5, .5], [-39.4, 105.5, .5], [-37.4, 107.4]], LOW); }],
  ['foundry', 160, async (w) => {
    await goes(w, 'from the quay to the steps of the Foundry\'s back', [[-39.4, 105.5, .5], [-41.8, 105.5, .5], [-43.2, 107.3, .5]], LOW); await goes(w, 'through the workshop into the Foundry', [[-46.4, 107.6, .6], [-51, 108.2, .6], [-56.5, 108.8]], 65.03);
    await goes(w, 'and back to the steps', [[-51, 108.2, .6], [-46.4, 107.6, .6]], 65.03); await goes(w, 'to the quay', [[-43.2, 107.3, .5], [-41.8, 105.5, .5], [-39.4, 105.5, .5], [-37.4, 107.4]], LOW);
  }],
  ['up', 160, async (w) => { if (!(await goes(w, 'to the cage', [[-37.2, Z, .4]], LOW))) return; await w.wait(9000); if (!(await goes(w, 'into it', [[X, Z, .5]], LOW))) return; if (!(await rides(w, HIGH, 'it takes him up to the hall'))) return; await goes(w, 'and out among the cloth', [[-30.8, Z, .5], [-27, Z], [-22, 110]], HIGH); }],
  ['gang', 200, (w) => w.gang('gorge-lift.bales', [-37.4, LOW + .05, 113.6], 0, { men: 3 })],
  ['finds', 80, async (w) => { await w.find([-38.6, LOW + .05, 127], -Math.PI / 2, 'satchel behind the cart'); await w.find([-33.9, LOW + .05, 93.9], 2.4, 'bundle in the corner'); }],
  // (no unseen wall over the landing's rail: whoever leaps comes down alive by his umbrella)
  ['leaps', 160, async (w) => {
    await w.put([-31.2, HIGH + .05, Z], Math.PI, 1500); const a = await w.is(); await w.p.keyboard.down('KeyW'); await w.wait(150); for (let i = 0; i < 3; i++) { await w.key('Space', 60); await w.wait(360); } await w.p.keyboard.up('KeyW');
    let still = 0, low = 1e9, last = await w.is(), jump = 0; const end = Date.now() + 90_000; while (still < 10 && Date.now() < end) { await w.wait(100); const v = await w.is(); low = Math.min(low, v.hp); jump = Math.max(jump, Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z)); still = Math.abs(v.y - last.y) < .02 ? still + 1 : 0; last = v; }
    w.check('over the landing\'s rail: down, alive, not set back', still >= 10 && low > 0 && jump < 12, `from ${a.y.toFixed(1)} to ${w.text(last)}, longest step ${jump.toFixed(1)} m, lowest health ${low}`);
  }],
  ['again', 90, async (w) => { await w.put([-37.6, LOW + .05, 97], w.SOUTH, 1500); await w.again('on the quay'); }],
];
