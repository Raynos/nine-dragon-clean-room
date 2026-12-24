// The sky cable (W20) by keys: from Engine Row over the boards into the cabin, down over the city to the tea terraces and out; it comes back for him, and takes him up again; and out over its rail in the
// middle of the way. As one is who comes there: on level 19.
export const save = 'after-mission-6', as = { level: 19, coins: 600 }, opens = ['sky-cable', 'tea-terraces'], reads = [['src/districts/sky-cable/gap.ts', 'STANDS = false', 'STANDS = true'], ['src/districts/tea-terraces/stands.ts', 'STANDS = false', 'STANDS = true']];
const U = 76.33 * Math.PI / 180, ux = Math.sin(U), uz = Math.cos(U), ROW = [-224.285, -100.4], TEA = [206.47, 4.37], HIGH = 450.07, LOW = 404, IN = 3.99, by = ([x, z], out) => [x + ux * out, z + uz * out];
const here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos, c = window.one.game.rides.rides.find((r) => r.spec.id === 'sky-cable'); return { x, y, z, at: c?.at ?? null, aboard: c?.aboard ?? null, k: c ? c.s / c.track.length : 0 }; });
async function goes(w, what, way, Y) {
  for (const [x, z, near = .5] of way) { await w.e.walk(x, z, near, 20, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 1.6 || Math.abs(q.y - Y) > .7) { w.check(what, false, `on the way to ${x.toFixed(1)}, ${z.toFixed(1)}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
const comes = async (w, stop, secs) => { const from = Date.now(); let q = await here(w); while (q.at !== stop && Date.now() - from < secs * 1000) { await w.wait(500); q = await here(w); } await w.wait(1500); return { ...q, took: Math.round((Date.now() - from) / 1000) }; };
const lands = async (w, stop, Y, what) => { const q = await comes(w, stop, 320); w.check(what, q.at === stop && q.aboard === 0 && Math.abs(q.y - Y) < .5, `${JSON.stringify(q)}, by the wall clock`); };
export default [
  ['down', 420, async (w) => {
    if (!(await w.arrives('engine-row/stop'))) return; await w.put([by(ROW, -3)[0], HIGH, by(ROW, -3)[1]], 0, 2000); await comes(w, 0, 60);
    if (!(await goes(w, 'from the row over the boards into the cabin', [by(ROW, .6), by(ROW, IN)], HIGH))) return; await lands(w, 1, LOW, 'it takes him down over the city to the terraces'); await goes(w, 'and out on the open place', [by(TEA, -.6), by(TEA, 3)], LOW);
  }],
  ['up', 420, async (w) => {
    await w.put([by(TEA, 3)[0], LOW, by(TEA, 3)[1]], 0, 2000); const q = await comes(w, 1, 90); w.check('it is there, or comes for him', q.at === 1, JSON.stringify(q));
    if (!(await goes(w, 'from the open place into the cabin', [by(TEA, -.6), by(TEA, -IN)], LOW))) return; await lands(w, 0, HIGH, 'it takes him up to the wind engines'); await goes(w, 'and out on the row', [by(ROW, .6), by(ROW, -3)], HIGH);
  }],
  ['called', 240, async (w) => {
    /* (he travels there: whoever is only put down 440 m away falls, for nothing stands there yet) */ if (!(await w.arrives('tea-terraces/stop'))) return; await w.put([by(TEA, 3)[0], LOW, by(TEA, 3)[1]], 0, 1500); const a = await comes(w, 1, 90); w.check('it comes to the terraces for whoever waits there', a.at === 1, JSON.stringify(a)); if (!(await w.arrives('engine-row/stop'))) return; await w.put([by(ROW, -3)[0], HIGH, by(ROW, -3)[1]], 0, 1500); const b = await comes(w, 0, 90); w.check('and to the row', b.at === 0, JSON.stringify(b));
  }],
];
