// Riverside's west quay, for somebody of level 8: the map offers the journey, he comes by it, drinks tea, beats both gangs and is paid, and the
// page is closed and opened again. No picture is drawn.
export const save = 'after-mission-6', as = { level: 8, coins: 600 };
const DEBTS = 'riverside.collectors', HOOKS = 'riverside.hook-men';
/** the place's own spots, as the page knows them */
const spot = (w, name) => w.p.evaluate((id) => { const m = window.one.game.marks[`riverside/${id}`]; return [[m.at.x, m.at.y, m.at.z], m.facing]; }, name);
const well = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });

export default [
  ['map', 150, async (w) => {
    // (from the square's stop, as a player: the map, the whole city, a click on Riverside, its button. He is never put on the quay, and the stop is not asked for by its name)
    if (!(await w.arrives('dragon-gate/stop'))) return; await w.wait(1500); await w.key('KeyM'); await w.wait(900); await w.press('City'); await w.wait(900);
    const card = () => w.p.evaluate(() => { const c = document.querySelector('.mmo-city'); return { name: c?.querySelector('strong')?.textContent ?? '', says: c?.innerText.replace(/\s+/g, ' ') ?? '' }; }), sheet = await w.p.evaluate(() => { const r = document.querySelector('.mmo-map canvas')?.getBoundingClientRect(); return r ? [r.x, r.y, r.width, r.height] : null; }); if (!w.check('the map opens', !!sheet)) return;
    let c = await card(); const seen = new Set(); for (let y = 0.05; y < 0.98 && c.name !== 'Riverside'; y += 0.045) for (let x = 0.1; x < 0.95 && c.name !== 'Riverside' && w.left() > 60; x += 0.06) { await w.tap(sheet[0] + sheet[2] * x, sheet[1] + sheet[3] * y, 30); await w.wait(60); c = await card(); seen.add(c.name); }
    if (!w.check('Riverside can be chosen on it by a click', c.name === 'Riverside', [...seen].join(', '))) return; if (!w.check('its card has the button', await w.press('Travel: '), c.says)) return;
    const v = await w.until((q) => q.ready && Math.abs(q.y - 64) < 2 && q.x > -82 && q.x < -38 && q.z > -128 && q.z < -68, 60); w.check('one click takes him to the quay', v.ready && Math.abs(v.y - 64) < 2 && v.x > -82 && v.x < -38 && v.z > -128 && v.z < -68, w.text(v)); await w.wait(1500);
    const a = await w.is(); await w.p.keyboard.down('KeyW'); await w.wait(900); await w.p.keyboard.up('KeyW'); const b = await w.is(); w.check('and he walks there by himself', Math.hypot(a.x - b.x, a.z - b.z) > 1, w.text(b));
  }],
  ['arrive', 60, (w) => w.arrives('riverside/stop')],
  ['tea', 25, async (w) => { const [p, f] = await spot(w, 'tea'); await w.counter(p, f, 'tea cart'); }],
  ['collectors', 130, async (w) => { await well(w); const [p, f] = await spot(w, 'stop'); await w.gang(DEBTS, p, f, { men: 3 }); }],
  ['hook-men', 130, async (w) => { await well(w); const [p, f] = await spot(w, 'quay'); await w.gang(HOOKS, p, f, { men: 3 }); }],
  ['ferryman', 130, async (w) => { await well(w); const [p, f] = await spot(w, 'north'); await w.gang('riverside.ferryman', p, f, { men: 2, most: 90 }); }],
  ['river', 170, async (w) => {
    // (he runs off the bank into the river: along the yard, where a chain is all there is, and from the quay. Twice he does nothing and has to get out by himself, else he swims back by keys)
    const stands = () => w.p.evaluate(() => { const { hero } = window.one.game; return { st: hero.st, y: hero.pos.y, x: hero.pos.x, z: hero.pos.z, hp: Math.round(window.one.game.fight.fighter.hp) }; });
    for (const [i, [x, z]] of [[-63.4, -69.1], [-64.4, -66.1], [-67.2, -58.1], [-69.7, -50.6], [-71.2, -47.1]].entries()) {
      const to = 1.25, own = i % 3 === 0; await well(w); await w.put([x, 64.1, z], to, 700); const was = await stands(); await w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, to); await w.wait(150);
      await w.p.keyboard.down('KeyW'); await w.wait(700); await w.key('Space'); await w.wait(900); await w.p.keyboard.up('KeyW'); await w.wait(300); const wet = await stands(); let v = wet, t = 0; if (!own) await w.p.keyboard.down('KeyS');
      for (; t < 14 && !(v.st === 'move' && v.y > 63.9); t += 0.25) { await w.wait(250); v = await stands(); } if (!own) await w.p.keyboard.up('KeyS');
      w.check(`from ${x}, ${z} into the river, and ${own ? 'left alone' : 'by keys'} he is out again`, wet.y < 63.8 && v.st === 'move' && v.y > 63.9, `${JSON.stringify(was)} wet ${JSON.stringify(wet)} after ${t.toFixed(1)} s ${JSON.stringify(v)}`);
    }
  }],
  ['crossing', 110, async (w) => {
    // up the steps on the quay, over the southern bridge, down on the far bank, some steps along it (the way to the Foundry), and the same way back
    await well(w); const goes = async (what, way, y) => { let r = { d: 0 }; for (const [x, z] of way) { r = await w.e.walk(x, z, 0.6, 14, { flat: true }); if (r.d > 1.3) break; } const v = await w.is(); w.check(what, r.d < 1.3 && Math.abs(v.y - y) < 0.4, w.text(v)); };
    await w.put([-61.4, 64.1, -70.6], w.NORTH, 1200); await goes('up the steps on to the bridge', [[-61, -73], [-59.2, -80.6]], 67.8); await goes('over it', [[-50, -82], [-41.2, -82]], 67.8); await goes('down to the far bank', [[-41.15, -80], [-40.6, -72.7]], 64);
    const p = await w.is(); await w.e.walk(-41.6, -66, 0.6, 4, { flat: true }); const q = await w.is(); w.check('the bank goes on from there', q.z > -67.5 && Math.abs(q.y - 64) < 0.4, `${w.text(p)} then ${w.text(q)}`);
    await goes('up again and over', [[-42.2, -72], [-41.15, -73.2], [-41.15, -80.6], [-50, -82], [-59, -82]], 67.8); await goes('and down to the quay', [[-59.2, -80.4], [-61.2, -72.2]], 64);
    await w.leaps('the far end', [-40.8, 67.9, -82], w.EAST, 63);
    // (over a parapet lies the river: he may fall in, and has to come out again by himself, on to the quay)
    for (const [what, z, to, out] of [['southern', -81, w.SOUTH, -70], ['northern', -83, w.NORTH, -98]]) { await w.leaps(`the ${what} parapet`, [-50, 67.9, z], to, 59); await w.e.walk(-63, out, 1, 7, { flat: true }); /* (from a boat it is a leap up) */ for (let i = 0; i < 3 && (await w.is()).y < 63.8; i++) { await w.p.keyboard.down('KeyW'); await w.key('Space', 80); await w.wait(900); await w.p.keyboard.up('KeyW'); await w.e.walk(-63, out, 1, 4, { flat: true }); } const v = await w.is(); w.check(`${what}: out of the water and up on the quay`, v.y > 63.8 && v.st !== 'swim', w.text(v)); }
  }],
  ['dice', 110, async (w) => {
    // (he sits down, plays once and gets up; then he sits down again and opens the pause menu first. Both times he has to walk away by himself)
    const table = () => w.p.evaluate(() => document.body.innerText.includes('Get up')), walks = async (how) => { const a = await w.is(); await w.p.keyboard.down('KeyS'); await w.wait(1200); await w.p.keyboard.up('KeyS'); const b = await w.is(); w.check(`${how} he walks away from the table`, Math.hypot(a.x - b.x, a.z - b.z) > 1, `${w.text(a)}, then ${w.text(b)}`); };
    const sits = async (n) => { const [p, f] = await spot(w, 'stop'); await w.put(p, f, 600); await w.e.walk(-65, -76, 0.5, 9); const v = await w.until((q) => q.use, 5); if (!w.check(`${n}: he can sit down`, /dice/.test(v.use ?? ''), w.text(v))) return false; await w.key('KeyE'); await w.wait(2500); return w.check(`${n}: he sits at the table`, await table(), await w.words(300)); };
    if (!(await sits('first'))) return; const was = (await w.is()).coins; await w.key('Digit1'); await w.wait(5000); const v = await w.is(); w.check('the throw costs or pays', v.coins !== was, `${was} to ${v.coins}`);
    await w.key('KeyE'); await w.wait(2500); w.check('with E he gets up', !(await table()), await w.words(300)); await walks('after E');
    if (!(await sits('second'))) return; await w.key('Escape'); await w.wait(1200); w.say('   after Escape it says:', await w.words(400)); await w.key('Escape'); await w.wait(1200); if (await table()) { await w.key('KeyE'); await w.wait(2500); } await walks('after Escape');
  }],
  ['again', 110, async (w) => { const [p, f] = await spot(w, 'quay'); await w.put(p, f, 1500); await w.again('on the quay'); }],
];
