// The Foundry, for somebody of level 11: he comes by the travel stop, sees the smith, eats, opens the three hidden things, beats the cutting crew and is paid,
// carries two bars, and the page is closed and opened again. Then the crew's second band and the third with the head cutter, whether they come after him, and
// leaps over the slag's railing, at the gate and at the shutter in the south. No picture is drawn.
export const save = 'after-mission-6', as = { level: 11, coins: 600 }, opens = ['foundry'];
/** the street */ const Y = 65.08, CREW = 'foundry.cutters', BEFORE = [-68, Y, 138.8], DOWN = -.2;

const well = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const tasks = (w) => w.p.evaluate(() => (window.one.mmo.tasks ?? []).map((k) => `${k.name}: ${k.lines.map((l) => l.text).join(', ')}`).join(' | '));
const crew = (w) => w.p.evaluate((den) => { const h = window.one.game.hero.pos; return window.one.game.fight.dens.of(den).filter((m) => m.alive && !m.yielded).map((m) => ({ name: m.name, awake: !!m.awake, far: Math.hypot(m.pos.x - h.x, m.pos.z - h.z) })); }, CREW);
/** far away, until the next band stands there */
const next = async (w) => { await w.put([-67, Y, 101.2], w.SOUTH, 2500); await w.p.evaluate((den) => window.one.visit.city.hurry(den, 1, 60), CREW); await w.wait(2500); await well(w); };

export default [
  ['arrive', 150, (w) => w.arrives('foundry/stop')],
  ['smith', 25, (w) => w.counter([-55.1, Y, 119.23], w.EAST, 'smith')],
  ['kitchen', 25, (w) => w.counter([-56.07, Y, 136.7], 1.22, 'kitchen')],
  ['finds', 60, async (w) => { await w.find([-70.23, Y, 108.59], -1.36, 'bag behind the furnace'); await w.find([-53.45, Y, 141.24], .27, 'satchel at the railing'); await w.find([-81.94, Y, 157.06], -1.53, 'chest by the last ladle'); }],
  ['gang', 110, async (w) => { await well(w); await w.gang(CREW, BEFORE, DOWN, { men: 3 }); }],
  ['bars', 60, async (w) => {
    await w.put([-56.6, Y, 125.8], w.EAST, 1500); let v = await w.until((q) => q.use, 6); if (!w.check('he can take the bars', v.use === 'Take the bars', `${w.text(v)}; ${await tasks(w)}`)) return; const was = v.coins; await w.key('KeyE'); await w.wait(1200);
    await w.e.walk(-60, 131, 1, 9); await w.e.walk(-59.4, 139.5, 1, 9); await w.e.walk(-56.6, 144.2, 1, 9); v = await w.until((q) => q.use, 6); w.check('he can hand them over', v.use === 'Hand them over', `${w.text(v)}; ${await tasks(w)}`); await w.key('KeyE'); v = await w.until((q) => q.coins > was, 6); w.check('the bars are paid', v.coins > was, `${was} to ${v.coins}`);
  }],
  ['again', 110, async (w) => { await w.put([-61.7, Y, 125.7], w.SOUTH, 1500); await w.again('at the casting bed'); }],
  ['second', 130, async (w) => { await next(w); await w.gang(CREW, BEFORE, DOWN, { men: 2, pays: false }); }],
  ['head', 150, async (w) => { await next(w); w.say('   who stands there:', JSON.stringify(await crew(w))); await w.gang(CREW, BEFORE, DOWN, { men: 3, pays: false, most: 90 }); }],
  ['follows', 60, async (w) => {
    await next(w); await w.put(BEFORE, DOWN, 800); await w.e.walk(-70.2, 147, 1, 9, { until: async () => (await crew(w)).some((m) => m.awake) }); const met = await crew(w); if (!w.check('they come for him', met.some((m) => m.awake), JSON.stringify(met))) return;
    await w.put([-68.5, Y, 131], w.SOUTH, 200); const was = await crew(w); let least = Infinity; for (let i = 0; i < 40 && least > 3; i++) { await w.wait(150); least = Math.min(least, ...(await crew(w)).filter((m) => m.awake).map((m) => m.far)); }
    w.check('they follow him up the street', least < 3.5, `from ${Math.min(...was.map((m) => m.far)).toFixed(1)} to ${least.toFixed(1)} m`);
  }],
  ['leaps', 60, async (w) => {
    await w.p.evaluate(() => window.one.game.put('foundry/stop')); await w.wait(6000); await well(w);
    for (const [what, at, facing] of [["the slag's railing", [-58, Y, 141.5], w.EAST], ["the slag's railing by the kitchen", [-57.5, Y, 131.5], w.EAST], ['the gate', [-70.7, Y, 86], .29 + Math.PI], ['the shutter', [-75.4, Y, 158], -.5]]) { await w.leaps(what, at, facing, 64.4); const v = await w.is(); w.check(`${what}: he is still in the street`, v.x > -92 && v.x < -46 && v.z > 79 && v.z < 164.5, w.text(v)); }
  }],
];
