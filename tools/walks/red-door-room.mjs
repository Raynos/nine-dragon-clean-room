// Red Door while the theatre stands: up the steps to its side door by the keys, in to his room over the theatre by E, and out again to the same door. Then the
// page is closed in the room and opened again. And whoever hasn't done mission 3 yet finds no way in there.
export const save = 'red-door';
/** the bare address, as a player has it: `?city=city` always leads to the city, also from the room */
export const url = '?mute=1';

const Y = 192.05, W = (s, q, y = Y) => [160.05 + 0.6795 * s - 0.7337 * q, y, 35.56 + 0.7337 * s + 0.6795 * q], OUT = Math.atan2(-0.7337, 0.6795), DOOR = W(21.2, 2);
const place = (w) => w.p.evaluate(() => window.one?.game?.id ?? null).catch(() => null), goes = async (w, what, [x, , z], near = 0.7) => { const r = await w.e.walk(x, z, near, 12, { flat: true }); return w.check(what, r.d < near + 0.5, `${r.d.toFixed(1)} m off, y ${r.y?.toFixed(1)}, ${r.took.toFixed(1)} s`); };
/** E takes him somewhere else */
const through = async (w, what) => { const was = await place(w); await w.key('KeyE'); let is = was; const v = await w.until(async (q) => { is = await place(w); return q.ready && is && is !== was; }, 60); await w.wait(1500); return w.check(what, is && is !== was, `from ${was} to ${is}, ${w.text(v)}`); };

export default [
  ['door', 150, async (w) => {
    await w.open(); w.say('   he begins in', await place(w), w.text(await w.is())); await w.put(W(27, 8), OUT + Math.PI, 1500); await goes(w, 'before the side door', W(22.5, 5)); await goes(w, 'up its steps', W(21.2, 2.1));
    const v = await w.until((q) => q.use, 5); w.check('at the door there is something to press', /room/i.test(v.use ?? ''), w.text(v));
  }],
  ['in', 90, async (w) => { await through(w, 'E takes him into his room'); }],
  ['out', 90, async (w) => {
    await w.e.walk(1.75, 4.9, 0.6, 12, { flat: true }); const v = await w.until((q) => q.use, 4); if (!w.check('at its door there is a way out', !!v.use, w.text(v))) return;
    if (await through(w, 'E takes him out again')) { const q = await w.is(); w.check('he stands before the side door', Math.hypot(q.x - DOOR[0], q.z - DOOR[2]) < 1.5, w.text(q)); }
  }],
  // (last of the two: after it he is in the room again)
  ['again', 150, async (w) => { await w.put(DOOR, OUT + Math.PI, 1500); await w.until((q) => q.use, 5); if (await through(w, 'E takes him in once more')) await w.again('in his room'); }],
  ['before', 120, async (w) => {
    // (his save, as if mission 3 were still before him)
    await w.p.evaluate(() => { const { save } = window.one.visit.quests; save.over = save.over.filter((o) => !['m3', 'm4', 'm5'].includes(o.id)); delete save.on.m6; }); await w.again('without mission 3'); await w.put(DOOR, OUT + Math.PI, 1500);
    const v = await w.until((q) => q.use, 4); w.check('before mission 3 there is no way in', !/room/i.test(v.use ?? ''), w.text(v));
  }],
];
