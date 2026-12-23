// Riverside's west quay, for somebody of level 8: the map offers the journey, he comes by it, drinks tea, beats both gangs and is paid, and the
// page is closed and opened again. No picture is drawn.
export const save = 'after-mission-6', as = { level: 8, coins: 600 };
const DEBTS = 'riverside.collectors', HOOKS = 'riverside.hook-men';
/** the place's own spots, as the page knows them */
const spot = (w, name) => w.p.evaluate((id) => { const m = window.one.game.marks[`riverside/${id}`]; return [[m.at.x, m.at.y, m.at.z], m.facing]; }, name);
const well = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });

export default [
  ['map', 100, async (w) => {
    await w.open(); const v = await w.until(() => w.p.evaluate(() => !!window.one?.mmo?.city?.stops?.length).catch(() => false), 60), s = await w.p.evaluate(() => { const q = window.one.mmo.city?.stops.find((c) => c.id.includes('riverside')); return q ? { id: q.id, name: q.name, found: q.found } : null; });
    w.check('the map offers the journey after mission 6', !!s?.found, `${JSON.stringify(s)}; ${w.text(v)}`);
  }],
  ['arrive', 150, (w) => w.arrives('riverside/stop')],
  ['tea', 25, async (w) => { const [p, f] = await spot(w, 'tea'); await w.counter(p, f, 'tea cart'); }],
  ['collectors', 130, async (w) => { await well(w); const [p, f] = await spot(w, 'stop'); await w.gang(DEBTS, p, f, { men: 3 }); }],
  ['hook-men', 130, async (w) => { await well(w); const [p, f] = await spot(w, 'quay'); await w.gang(HOOKS, p, f, { men: 3 }); }],
  ['again', 110, async (w) => { const [p, f] = await spot(w, 'quay'); await w.put(p, f, 1500); await w.again('on the quay'); }],
];
