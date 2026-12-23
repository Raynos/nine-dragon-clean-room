// The Foundry, for somebody of level 11: he comes by the map's own button, sees the smith, eats, opens the six hidden things, looks out over the slag, beats the cutting crew and is paid,
// carries two bars, and the page is closed and opened again. Then the crew's second band and the third with the head cutter, whether they come after him, and
// leaps over the slag's railing and at the gate (in the south the rolling street goes on: foundry-rolls.mjs). No picture is drawn.
export const save = 'after-mission-6', as = { level: 11, coins: 600 };
/** the street */ export const Y = 65.08, CREW = 'foundry.cutters', BEFORE = [-68, Y, 138.8], DOWN = -.2;

export const well = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const tasks = (w) => w.p.evaluate(() => (window.one.mmo.tasks ?? []).map((k) => `${k.name}: ${k.lines.map((l) => l.text).join(', ')}`).join(' | '));
export const crew = (w) => w.p.evaluate((den) => { const h = window.one.game.hero.pos; return window.one.game.fight.dens.of(den).filter((m) => m.alive && !m.yielded).map((m) => ({ name: m.name, awake: !!m.awake, far: Math.hypot(m.pos.x - h.x, m.pos.z - h.z) })); }, CREW);
/** far away, until the next band stands there */
export const next = async (w) => { await w.put([-67, Y, 101.2], w.SOUTH, 2500); await w.p.evaluate((den) => window.one.visit.city.hurry(den, 1, 60), CREW); await w.wait(2500); await well(w); };

export default [
  ['map', 150, async (w) => {
    // (from the square, as a player: the map, the whole city, a click on the Foundry, its button. The stop is not asked for by its name: so it was once open, and known to nobody)
    if (!(await w.arrives('dragon-gate/stop'))) return; await w.wait(1500); await w.key('KeyM'); await w.wait(900); await w.press('City'); await w.wait(900);
    const card = () => w.p.evaluate(() => { const c = document.querySelector('.mmo-city'); return { name: c?.querySelector('strong')?.textContent ?? '', says: c?.innerText.replace(/\s+/g, ' ') ?? '' }; }), sheet = await w.p.evaluate(() => { const r = document.querySelector('.mmo-map canvas')?.getBoundingClientRect(); return r ? [r.x, r.y, r.width, r.height] : null; }); if (!w.check('the map opens', !!sheet)) return;
    let c = await card(); const seen = new Set(); for (let y = 0.05; y < 0.98 && c.name !== 'The Foundry'; y += 0.045) for (let x = 0.1; x < 0.95 && c.name !== 'The Foundry' && w.left() > 60; x += 0.06) { await w.tap(sheet[0] + sheet[2] * x, sheet[1] + sheet[3] * y, 30); await w.wait(60); c = await card(); seen.add(c.name); }
    if (!w.check('the Foundry can be chosen on it by a click', c.name === 'The Foundry', [...seen].join(', '))) return; if (!w.check('its card has the button', await w.press('Travel: '), c.says)) return;
    const there = (q) => q.ready && Math.abs(q.y - Y) < 2 && Math.hypot(q.x + 62.3, q.z - 109.7) < 5, v = await w.until(there, 60); w.check('one click takes him to the Foundry', there(v), w.text(v)); await w.wait(1500);
    const a = await w.is(); await w.p.keyboard.down('KeyW'); await w.wait(900); await w.p.keyboard.up('KeyW'); const b = await w.is(); w.check('and he walks there by himself', Math.hypot(a.x - b.x, a.z - b.z) > 1, w.text(b));
  }],
  ['smith', 25, (w) => w.counter([-55.1, Y, 119.23], w.EAST, 'smith')],
  ['kitchen', 25, (w) => w.counter([-56.07, Y, 136.7], 1.22, 'kitchen')],
  ['finds', 60, async (w) => { await w.find([-70.23, Y, 108.59], -1.36, 'bag behind the furnace'); await w.find([-53.45, Y, 141.24], .27, 'satchel at the railing'); await w.find([-81.94, Y, 157.06], -1.53, 'chest by the last ladle');
    for (const [n, what] of [[4, 'cash box by the casting pit'], [5, 'case under the painted hammer'], [6, 'red chest at the shut store']]) { const m = await w.p.evaluate((k) => { const q = window.one.game.marks[k]; return q && [[q.at.x, q.at.y, q.at.z], q.facing]; }, `foundry/find ${n}`); if (w.check(`${what}: its place is known`, !!m)) await w.find(m[0], m[1], what); } }],
  ['view', 45, async (w) => {
    const m = await w.p.evaluate(() => { const q = window.one.game.marks['foundry/view']; return [[q.at.x, q.at.y, q.at.z], q.facing]; }), was = (await w.is()).xp; await w.put(m[0], m[1], 1200); const v = await w.until((q) => q.use === 'Look out', 6); if (!w.check('he can look out over the slag', v.use === 'Look out', w.text(v))) return;
    await w.key('KeyE'); await w.wait(2500); await w.until((q) => q.use === 'Look out', 14); const now = await w.is(), seen = await w.p.evaluate(() => window.one.visit.won.finds.filter((f) => f.includes('foundry'))); w.check('the view is his, and he stands there again', seen.some((f) => f.includes('slag')) && now.ready !== false, `${seen.join(', ')}; ${w.text(now)}, xp before ${was}`);
    // (no Escape: after the lens has come back it opens the pause, and all that follows would stand still)
    await w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, 215 * Math.PI / 180); const a = await w.is(); await w.p.keyboard.down('KeyW'); await w.wait(900); await w.p.keyboard.up('KeyW'); const b = await w.is(); w.check('and he walks on', Math.hypot(a.x - b.x, a.z - b.z) > 1, w.text(b));
  }],
  ['gang', 110, async (w) => { await well(w); await w.gang(CREW, BEFORE, DOWN, { men: 3 }); }],
  ['thieves', 110, async (w) => { await well(w); await w.gang('foundry.bar-thieves', [-69.5, Y, 83.6], 0, { men: 3, pays: false }); }],
  ['bars', 60, async (w) => {
    await w.put([-56.6, Y, 125.8], w.EAST, 1500); let v = await w.until((q) => q.use, 6); if (!w.check('he can take the bars', v.use === 'Take the bars', `${w.text(v)}; ${await tasks(w)}`)) return; const was = v.coins; await w.key('KeyE'); await w.wait(1200);
    await w.e.walk(-60, 131, 1, 9); await w.e.walk(-58.6, 140, .8, 9); await w.e.walk(-56, 144.3, .5, 9); v = await w.until((q) => q.use, 6); w.check('he can hand them over', v.use === 'Hand them over', `${w.text(v)}; ${await tasks(w)}`); await w.key('KeyE'); v = await w.until((q) => q.coins > was, 6); w.check('the bars are paid', v.coins > was, `${was} to ${v.coins}`);
  }],
  ['again', 110, async (w) => { await w.put([-61.7, Y, 125.7], w.SOUTH, 1500); await w.again('at the casting bed'); }],
  ['second', 130, async (w) => { await next(w); await w.gang(CREW, BEFORE, DOWN, { men: 2, pays: false }); }],
  ['head', 150, async (w) => { await next(w); await well(w); w.say('   who stands there:', JSON.stringify(await crew(w))); await w.gang(CREW, BEFORE, DOWN, { men: 3, pays: false, most: 90 }); }],
  ['follows', 60, async (w) => {
    await next(w); await w.put(BEFORE, DOWN, 800); await w.e.walk(-70.2, 147, 1, 9, { until: async () => (await crew(w)).some((m) => m.awake) }); const met = await crew(w); if (!w.check('they come for him', met.some((m) => m.awake), JSON.stringify(met))) return;
    await w.put([-68.5, Y, 131], w.SOUTH, 200); const was = await crew(w); let least = Infinity; for (let i = 0; i < 40 && least > 3; i++) { await w.wait(150); least = Math.min(least, ...(await crew(w)).filter((m) => m.awake).map((m) => m.far)); }
    w.check('they follow him up the street', least < 3.5, `from ${Math.min(...was.map((m) => m.far)).toFixed(1)} to ${least.toFixed(1)} m`);
  }],
  ['leaps', 60, async (w) => {
    await w.p.evaluate(() => window.one.game.put('foundry/stop')); await w.wait(6000); await well(w);
    for (const [what, at, facing] of [["the slag's railing", [-58, Y, 141.5], w.EAST], ["the slag's railing by the kitchen", [-57.5, Y, 131.5], w.EAST], ['the gate', [-70.7, Y, 86], .29 + Math.PI]]) { await w.leaps(what, at, facing, 64.4); const v = await w.is(); w.check(`${what}: he did leap`, Math.hypot(v.x - at[0], v.z - at[2]) > .5, w.text(v)); w.check(`${what}: he is still in the street`, v.x > -92 && v.x < -46 && v.z > 79 && v.z < 164.5, w.text(v)); }
  }],
];
