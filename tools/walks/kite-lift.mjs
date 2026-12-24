// The washers' lift by keys: from Station Road's travel stop to the landing at the railing, up over the gorge to the terrace before the Kite Roofs' street, into that street, and back down; then leaps at
// the terrace's edges, and the page opened again up there.
export const save = 'after-mission-6', as = { level: 17, coins: 300 }, opens = ['kite-lift', 'kite-makers'];
const LOW = 250.12, HIGH = 395.1, HEAD = [170, -83.6], FOOT = [180.1, 38.4];
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
async function goes(w, what, way, Y) {
  for (const [x, z, near = 1] of way) { await w.e.walk(x, z, near, 22, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 3 || Math.abs(q.y - Y) > .7) { w.check(what, false, `on the way to ${x}, ${z}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const rides = async (w, up) => { const from = Date.now(); let v = await w.until((q) => (up ? q.y > HIGH - .3 : q.y < LOW + .5), 75); await w.wait(1400); v = await w.is(); w.check(up ? 'it takes him up to the terrace' : 'it takes him down to the road', Math.abs(v.y - (up ? HIGH : LOW)) < .4, `${w.text(v)}, ${((Date.now() - from) / 1000).toFixed(0)} s by the wall clock`); };
export default [
  ['up', 260, async (w) => {
    if (!(await w.arrives('station-road/travel'))) return;
    if (!(await goes(w, 'from the travel stop along the road to the landing and into the cage', [[184.5, 20], [188, 30], [189.4, 37.4], [186, 38.2, .6], [183, 38.2, .5], [...FOOT, .5]], LOW))) return; await rides(w, true);
    await goes(w, 'out on the terrace and on into the street', [[HEAD[0], -87.6, .6], [177.6, -91.6], [178.4, -97.4], [177.6, -104], [176, -112]], HIGH);
  }],
  ['down', 200, async (w) => { if (!(await goes(w, 'back over the terrace into the cage', [[177.8, -104], [178.4, -97.4], [177.4, -91.6], [HEAD[0], -88, .6], [...HEAD, .5]], HIGH))) return; await rides(w, false); await goes(w, 'and out on the road', [[183.4, 38.2, .5], [188.6, 37.6], [188, 30]], LOW); }],
  ['called', 120, async (w) => { await w.put([178, HIGH, -92], 0, 1200); await goes(w, 'he waits at the upper landing', [[HEAD[0], -87.4, .5]], HIGH); await w.wait(20_000); await goes(w, 'it has come for him, and he steps in', [[...HEAD, .5]], HIGH); }],
  ['again', 90, async (w) => { await w.put([179, HIGH, -93], w.SOUTH, 1500); await w.again('on the terrace'); }],
];
