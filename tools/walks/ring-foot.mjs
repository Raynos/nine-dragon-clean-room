// The spiral of Hum Street by keys: over the end of the Gauge's bridge in at its door, up the street and over the dance floor and the tailors' loft to its head; down again by the street, over the
// benders' yard to the lowest bay, and out where he came in. Then its two gangs, and up the loudspeakers onto the roof of the bar.
export const save = 'square', as = { level: 5, coins: 0 }, opens = ['ring-foot', 'hum-street'];
const RAD = Math.PI / 180;
/** a place in a bay: src/districts/white-wards/where.ts, `on` */
const on = (bay, x, z, up = 0) => { const a = (bay * 15 + 7.5) * RAD, r = 20.9 - z; return [Math.cos(a) * r - Math.sin(a) * x, 331.04 + 23 / 24 * (bay + 1) + up, -140 + Math.sin(a) * r + Math.cos(a) * x]; };
const faces = (bay, turn) => (270 - (bay * 15 + 7.5) + turn) * RAD, here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
/** along the street from bay to bay, two points in each: the level, and the head of the steps */
const street = (from, to) => { const out = [], d = Math.sign(to - from); for (let b = from; b !== to + d; b += d) out.push(on(b, -1.6, 2.5)); return out; };
async function goes(w, what, way) {
  for (const [x, y, z] of way) { await w.e.walk(x, z, .7, 14, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 1.6 || Math.abs(q.y - y) > 1.1) { w.check(what, false, `on the way to ${[x, y, z].map((v) => v.toFixed(1))}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const DOOR = [on(-122, .2, -4.5), on(-122, 0, -1), on(-122, -1.2, 2.4)], paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
async function gang(w, id, at, bay, turn) { const had = await paid(w); await w.put(at, faces(bay, turn), 1500); for (let i = 0; i < 3 && (await paid(w)) === had; i++) { await w.until((q) => q.men, 60, id); if (!(await w.gang(id, at, faces(bay, turn), { pays: false }))) return; await w.wait(3000); } w.check('the contract is paid', (await paid(w)) > had, w.text(await w.is())); }
export default [
  ['up', 240, async (w) => {
    if (!(await w.arrives('hum-street/stop'))) return; await w.put([24.5, 215.13, -151.4], faces(-122, 0), 2500);
    if (!(await goes(w, 'from the bridge in at the door', DOOR))) return;
    if (!(await goes(w, 'up the street to the dance floor', [...street(-121, -112), on(-112, -2.17, 4.6), on(-112, -2.2, 8.4), on(-112, 1, 12)]))) return;
    if (!(await goes(w, 'by the stairs over the hollow to the tailors', [on(-112, 3.6, 14.6), on(-112, 3.6, 19, 1.7), on(-112, 3.6, 23.4, 3.3), on(-105, -2.2, 6), on(-105, -2.1, 3), ...street(-104, -97)]))) return;
    await goes(w, 'over the loft to the head of the street', [on(-97, -2.17, 5), on(-97, -3.2, 8), on(-97, -3, 11), on(-97, 2.6, 10.4), on(-93, -4, 5.8), on(-93, -2.2, 5.4), on(-93, -2.1, 3), ...street(-92, -90)]);
  }],
  ['down', 240, async (w) => {
    if (!(await w.arrives('ring-foot/stop'))) return; await w.put(on(-91, -1.6, 2.5, .1), faces(-91, -90), 2000);
    if (!(await goes(w, 'down the loft\'s other stair', [...street(-92, -97), on(-97, -2.17, 5), on(-97, -4, 9), on(-97, -4, 12.8), on(-97, -4, 16, -1.5), on(-97, -4.1, 20.1, -2.87), on(-103, -.4, 5.7), on(-103, -2.1, 5.2), on(-103, -2.1, 3)]))) return;
    if (!(await goes(w, 'down the street, and by the dance floor\'s lower stairs', [...street(-104, -112), on(-112, -2.17, 5), on(-112, -3, 8), on(-112, -5, 13.7), on(-112, -8.6, 13.7, -1.25), on(-112, -12, 13.7, -2.5), on(-119, -.4, 5.7), on(-119, -2.1, 5.2), on(-119, -2.1, 3)]))) return;
    if (!(await goes(w, 'down to the lowest bay, and up to the door', [...street(-120, -133), ...street(-132, -123)]))) return;
    await goes(w, 'and out onto the bridge', [...DOOR].reverse().concat([[24.5, 215.1, -151.4]]));
  }],
  ['copper', 200, async (w) => { await w.arrives('ring-foot/stop'); await gang(w, 'ring-foot.copper', on(-118, -1.2, 2.6, .1), -118, 180); }],
  ['yard', 200, async (w) => { await w.arrives('ring-foot/stop'); await gang(w, 'ring-foot.breakers', on(-127, -2.2, 5.4, .1), -127, 0); if (w.left() > 60) { await w.put(on(-127, -4.6, 14, .1), faces(-127, 0), 800); await goes(w, 'from the yard down to the lowest bay', [on(-127, -4.6, 17.4, -1.4), on(-127, -4.6, 21.5, -2.87), on(-133, -.4, 5.7), on(-133, -2.1, 5.2), on(-133, -2.1, 3)]); } }],
];
