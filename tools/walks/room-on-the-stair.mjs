// His room on the stair, after mission 6: up the street by the keys, in by E, his shelf opened, the page closed and opened again in the room by "Continue",
// and out of the door again to the stair.
export const save = 'after-mission-6', as = { level: 7, coins: 200 }, url = '?mute=1';
/** the page's own names: the room is 'stair-room', the street after mission 6 'roofs-fallen' */
const place = (w) => w.p.evaluate(() => window.one?.game?.id ?? null).catch(() => null);
const comes = async (w, what, id, secs = 60) => { let is = null; const v = await w.until(async (q) => { is = await place(w); return q.ready && is === id; }, secs); await w.wait(1500); return w.check(what, is === id, `he is in ${is}, ${w.text(v)}`); };

export default [
  ['street', 150, async (w) => {
    await w.open('?city=stair-street'); w.say('   he begins in', await place(w), w.text(await w.is()));
    for (const [x, z] of [[0, 21], [0, 29], [1.2, 34.6], [3.3, 34.6]]) { const r = await w.e.walk(x, z, 0.6, 14, { flat: true }); w.say(`   to ${x}, ${z}: ${r.d.toFixed(1)} m off, y ${r.y?.toFixed(1)}, ${r.took.toFixed(1)} s`); }
    const v = await w.until((q) => q.use, 5); w.check('at the door there is something to press', !!v.use, w.text(v));
  }],
  ['in', 90, async (w) => { await w.key('KeyE'); await comes(w, 'E takes him into his room', 'stair-room'); }],
  ['again', 120, async (w) => { await w.again('in his room'); await comes(w, 'the page opens in his room', 'stair-room', 5); }],
  ['shelf', 40, async (w) => {
    await w.e.walk(3.7, 3, 0.4, 10, { flat: true }); const v = await w.until((q) => q.use, 4); if (!w.check('at the shelf there is something to press', !!v.use, w.text(v))) return;
    await w.key('KeyE'); await w.wait(1500); w.say('   it says:', await w.words()); await w.key('Escape'); await w.wait(600);
  }],
  ['out', 90, async (w) => {
    await w.e.walk(1.45, 4.4, 0.5, 12, { flat: true }); const v = await w.until((q) => q.use, 4); if (!w.check('at the door there is a way out', !!v.use, w.text(v))) return;
    await w.key('KeyE'); if (await comes(w, 'E takes him out to the stair', 'roofs-fallen')) { const q = await w.is(); w.check('he stands before his door', Math.hypot(q.x - 3.3, q.z - 34.6) < 1.5, w.text(q)); }
  }],
];
