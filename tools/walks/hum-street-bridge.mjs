// Hum Street by keys, for somebody of level 6: over the landing on to the Gauge's bridge, the crew at the half-built gate, the patrol that walks before the
// arch, the shutter at the end, and back; and that nothing takes him over the rails.
export const save = 'after-mission-6', as = { level: 6, coins: 100 };
const D = 'hum-street', Y = 215.2, on = (t, o = 0) => [46.98 - 0.9217 * t - 0.388 * o, -159.77 + 0.388 * t - 0.9217 * o];
const his = (w) => w.p.evaluate(() => { const { pos: { x, y, z } } = window.one.game.hero, dx = x - 46.98, dz = z + 159.77; return { t: +(-0.9217 * dx + 0.388 * dz).toFixed(1), o: +(-0.388 * dx - 0.9217 * dz).toFixed(1), y: +y.toFixed(2) }; });
const men = (w, id) => w.p.evaluate((den) => window.one.game.fight.dens.of(den).map(({ pos: { x, y, z }, awake }) => ({ t: +(-0.9217 * (x - 46.98) + 0.388 * (z + 159.77)).toFixed(1), o: +(-0.388 * (x - 46.98) - 0.9217 * (z + 159.77)).toFixed(1), y: +y.toFixed(2), awake })), id);
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const put = (w, t, o, dir, ms) => { const [x, z] = on(t, o); return w.put([x, Y, z], dir, ms); }, walk = (w, t, o, secs) => { const [x, z] = on(t, o); return w.e.walk(x, z, 0.8, secs); };

export default [
  ['arrive', 170, async (w) => { if (await w.open('?city=city&clock=18')) await w.arrives(`${D}/stop`); }],
  ['landing', 60, async (w) => { await walk(w, -18, 0, 12); await walk(w, -10, 0.5, 9); const h = await his(w); w.say('   he stands at', JSON.stringify(h)); w.check('he walks from the stop on to the bridge', h.t > -13 && Math.abs(h.o) < 2.4 && Math.abs(h.y - 215.11) < 0.3, JSON.stringify(h)); w.say('   the crew:', JSON.stringify(await men(w, `${D}.gate-crew`))); }],
  ['round', 60, async (w) => {
    await put(w, -9, 0, w.WEST, 2500); const a = await men(w, `${D}.patrol`); await w.wait(6000); const b = await men(w, `${D}.patrol`); w.say('   the patrol:', JSON.stringify(a), JSON.stringify(b));
    w.check('the patrol walks', a.length === 2 && b.some((m, i) => Math.abs(m.t - a[i].t) > 2), `${a.length} men`);
  }],
  ['crew', 150, async (w) => { await heals(w); const [x, z] = on(-9); await w.gang(`${D}.gate-crew`, [x, Y, z], w.WEST); w.say('   he is at', JSON.stringify(await his(w))); }],
  ['patrol', 170, async (w) => { await heals(w); const [x, z] = on(8.6, -1); await w.gang(`${D}.patrol`, [x, Y, z], w.WEST); w.say('   he is at', JSON.stringify(await his(w))); }],
  ['end', 90, async (w) => {
    await put(w, 20, 0, w.WEST, 1200); await walk(w, 29, 0, 7); const far = await his(w); w.check('the shutter before the arch holds him', far.t > 25 && far.t < 27.3, JSON.stringify(far));
    // at a run and with a leap against both rails, where nothing stands before them
    for (const [t, o] of [[-14, 6], [-14, -6], [10, 6], [16, -6]]) { await put(w, t, 0, w.WEST, 500); const [x, z] = on(t, o); await Promise.all([w.e.walk(x, z, 0.4, 2.5), (async () => { for (let i = 0; i < 4; i++) { await w.wait(450); await w.p.keyboard.press('Space'); } })()]); await w.wait(900); const h = await his(w); w.check(`the rail holds him at ${t}, ${o}`, Math.abs(h.o) < 2.5 && h.y > 214.9, JSON.stringify(h)); }
  }],
  ['back', 60, async (w) => { await put(w, -12, 0, w.EAST, 800); await walk(w, -19, 0, 8); await walk(w, -24, -0.5, 8); const h = await his(w); w.check('and he comes back to the landing', h.t < -20.6 && h.y > 214.9, JSON.stringify(h)); }],
];
