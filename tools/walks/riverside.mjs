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
  ['again', 110, async (w) => { const [p, f] = await spot(w, 'quay'); await w.put(p, f, 1500); await w.again('on the quay'); }],
];
