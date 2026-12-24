// The floating market by keys: from Riverside's landing through the fence, over the plank way to the northern quay and back; onto the boats and from one to the next; into the water, and out of it by himself.
const Y = 64.03, D = 64, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const go = async (w, what, way, tall = .7) => {
  for (const [i, [x, z, y = D, near = .5]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 14, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .6 || Math.abs(v.y - y) > tall) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${[x, y, z].map((n) => n.toFixed(1))}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const back = (way) => way.slice(0, -1).reverse();
const OVER = [[-41.2, -71.6, Y], [-41, -74, 64.4, .4], [-39.6, -74.4, 64.2, .4], [-39.1, -76.6, Y], [-36.2, -76.4, Y], [-28, -76.4, Y], [-20, -78.2, Y], [-7.8, -78.4, Y], [-7.8, -86, D], [-7.8, -94.1, D], [-14.3, -94.1, D], [-14.3, -101, D], [-14.3, -106.4, Y]];
const BOATS = [[-28, -86.6, Y], [-28.4, -84.2, D], [-27.4, -82.7, D], [-28.4, -84.2, D], [-28, -86.6, Y]];
export default [
  ['over', 150, async (w) => { if (!(await w.arrives('floating-market/stop'))) return; await w.put([-41.2, Y, -71.6], Math.PI, 2500); if (await go(w, 'from Riverside over the water to the northern quay', OVER)) await go(w, 'and back', back(OVER)); }],
  ['boats', 90, async (w) => { await w.put([-28, Y, -86.6], 0, 2500); await go(w, 'from the quay onto one boat and the next, and back', BOATS); await w.put([-7.8, D, -88], Math.PI / 2, 1500); await go(w, 'over a plank to the fish boat', [[-7.8, -88], [-5.4, -88]]); }],
  ['water', 90, async (w) => { await w.put([-22, Y, -78.4], Math.PI, 1500); await w.e.walk(-22, -81, .5, 6, { flat: true }); const v = await w.is(); w.check('he falls into the canal and stands in it', v.y < 63.2, w.text(v)); await go(w, 'and climbs out by the steps', [[-20.6, -82.6, 62.5, .5], [-20.3, -83, 62.5, .5], [-20.3, -86.4, Y, .6]], .8); }],
  ['ferry', 120, async (w) => {
    await w.put([-28.6, Y, -77.4], Math.PI, 2000); const v = await w.until((q) => /ferryman/i.test(q.use ?? ''), 5); w.check('the ferryman talks', /ferryman/i.test(v.use ?? ''), w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(600); const says = await w.words(1200); w.check('and he says how it goes', /it comes back|falling in|this rope/.test(says), says.slice(0, 260)); }
    const here = async (x) => { for (let i = 0; i < 40; i++) { if (await w.p.evaluate((a) => { const r = window.one.game.rides.rides.find((q) => q.spec.id === 'floating-market'); return r?.at !== null && Math.abs(r.cars[0].pose.x - a) < .1; }, x)) return true; await w.wait(500); } return false; };
    w.check('the raft comes to where he waits', await here(-30.6), ''); await w.e.walk(-30.4, -80.4, .5, 8, { flat: true }); let n = await w.until((q) => q.x > -13, 40); w.check('the raft carries him down the canal', n.x > -13 && n.y > 63.8, w.text(n)); await w.wait(1500); await w.e.walk(-11.6, -78.2, .5, 6, { flat: true }); n = await w.is(); w.check('he steps off on the eastern quay', n.z > -78.9 && n.y > 63.8, w.text(n));
    await w.put([-30.4, Y, -78], Math.PI, 1000); await here(-30.6); await w.e.walk(-30.4, -80.4, .5, 6, { flat: true }); n = await w.is(); w.check('called from the other landing, it comes back for him', n.z < -79.6 && n.y > 63.8, w.text(n));
  }],
  ['work', 120, async (w) => {
    await w.put([-22.6, Y, -76.6], 0, 1500); const v = await w.until((q) => /work/i.test(q.use ?? ''), 6); w.check('there is work to be had', /work/i.test(v.use ?? ''), w.text(v)); if (!v.use) return; await w.key('KeyE'); await w.wait(900); w.check('he takes "Before they get out"', await w.press('Before they get out'), (await w.words(900)).slice(0, 200)); await w.wait(700);
    await w.put([-7.8, D, -88], -Math.PI / 2, 1200); await go(w, 'onto the eel boat', [[-7.8, -90.6], [-9.6, -90.4]], .7); let n = await w.until((q) => /eels/i.test(q.use ?? ''), 4); w.check('the eels are there to take', /eels/i.test(n.use ?? ''), w.text(n)); await w.key('KeyE'); await w.wait(500);
    await go(w, 'over the planks to the kitchen boat', [[-7.8, -90.6], [-7.8, -94.1], [-14.3, -94.1], [-14.3, -100.4], [-16.6, -100.4]]); n = await w.until((q) => /eels/i.test(q.use ?? ''), 4); w.check('the cook takes them', /eels/i.test(n.use ?? ''), w.text(n)); const had = n.coins; await w.key('KeyE'); await w.wait(1500); n = await w.is(); w.check('and it is paid', (n.coins ?? 0) > had, w.text(n));
  }],
];
