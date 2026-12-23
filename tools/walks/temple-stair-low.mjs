// The western public stair's lower half by somebody who has just begun: from Temple Street's stop through the arcade's gate and up nine storeys to the street at 162.5, on over the stepped bridge
// to Coffin Row's stop; and all the way back, out by the shelf's gate. And that the railings of streets and landings hold a sprint and leaps.
export const opens = ['temple-stair-low'];
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const STREET = [-97.3, 162.55, -38.2], GATE = [-107, 110, -26.4], ROW = [-101.4, 158.2, -53.4], mark = (w, name) => w.p.evaluate((id) => { const { x, y, z } = window.one.game.marks[id].at; return [x, y, z]; }, name);
/** by the W key from bend to bend of the way the enemies' own floor would lead somebody; he is given his life back at each, for it is the way that is asked about and not the fights on it */
async function follows(w, what, to) {
  const a = await w.is(), way = await w.p.evaluate(([[ax, ay, az], [bx, by, bz]]) => window.one.game.fight.nav.path({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz })?.map((q) => [q.x, q.y, q.z]) ?? null, [[a.x, a.y, a.z], to]);
  if (!w.check(`there is a way ${what}`, !!way?.length, w.text(a))) return; way.push(to);
  for (const [i, [x, y, z]] of way.entries()) { await heals(w); await w.e.walk(x, z, .7, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > 1.5 || Math.abs(v.y - y) > 1.7 || v.hp <= 0) return w.check(`${what}: bend ${i + 1} of ${way.length}`, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}; is ${w.text(v)}`); }
  w.check(`he walks ${what}`, true, `${way.length} bends, ${w.text(await w.is())}`);
}
/** the stepped bridge, s metres along it (src/districts/temple-stair/plan.ts, `on`) */ const on = (s) => [-102.3 + 0.4013 * s, -49.6 + 0.9159 * s], says = async (w) => w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null));
const bridge = async (w, what, way, y) => { for (const [x, z] of way) { await heals(w); await w.e.walk(x, z, .6, 9, { flat: true }); } const v = await w.is(), [x, z] = way.at(-1); w.check(what, Math.hypot(v.x - x, v.z - z) < 1.3 && Math.abs(v.y - y) < .7, w.text(v)); };
async function run(w, at, facing) {
  await w.put(at, facing, 900); let far = 0, low = Infinity; await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(150);
  for (let i = 0; i < 16; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); const v = await w.is(); far = Math.max(far, Math.hypot(v.x - at[0], v.z - at[2])); low = Math.min(low, v.y); }
  await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await w.wait(900); return { far, low, v: await w.is() };
}

export default [
  ['street', 200, async (w) => { if (!(await w.arrives('temple-street/stop'))) return; await w.wait(1500); await follows(w, 'from Temple Street\'s stop to the arcade\'s gate', GATE); }],
  ['up', 260, async (w) => { await follows(w, 'through the gate and up nine storeys to the street at 162', STREET); await bridge(w, 'over the stepped bridge into Coffin Row', [on(8.6), on(4), on(.3), [ROW[0], ROW[2]]], ROW[1]); await follows(w, 'to Coffin Row\'s stop', await mark(w, 'coffin-row/stop')); await says(w); }],
  ['back', 300, async (w) => { await follows(w, 'from the stop back to the bridge', ROW); await bridge(w, 'over the bridge to the street', [on(.3), on(4), on(8.6), [STREET[0], STREET[2]]], STREET[1]); await follows(w, 'down nine storeys', [-102.9, 110, -29.9]); await follows(w, 'out by the shelf\'s gate', [-101.9, 110, -21.5]); await follows(w, 'to Temple Street\'s stop', await mark(w, 'temple-street/stop')); await says(w); }],
  ['again', 120, async (w) => { await w.put([-101, 127.6, -33.5], 1, 2000); await w.again('the street at 127'); }],
  ['holds', 260, async (w) => {
    for (const [what, x, y, z, tx, tz] of [['the lowest street over the gorge', -101, 110, -33, -92, -28], ['its northern end', -99, 110, -36.5, -95, -44], ['the street at 127, to the gorge', -101, 127.5, -33, -92, -28], ['its southern end', -103.5, 127.5, -29.5, -108, -21], ['the street at 145, its northern end', -99, 145, -36.5, -95, -44], ['the landing at 116', -104.6, 115.83, -31.2, -96, -26.5], ['the landing at 156', -104.6, 156.67, -31.2, -96, -26.5]]) {
      const { far, low, v } = await run(w, [x, y + .1, z], Math.atan2(tx - x, tz - z)); w.check(`${what} holds him`, far > .4 && low > y - 3.2 && v.hp > 0, `moved ${far.toFixed(1)} m, lowest ${low.toFixed(1)}, ${w.text(v)}`); }
  }],
];
