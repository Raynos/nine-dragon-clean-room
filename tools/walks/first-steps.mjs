// A new player's first way: he stands where he stood behind the title, looks down the lane of lanterns, sees the first arrow without turning, and comes by it to the cable car of mission 1.
const FIRST = [-10.3, 120], CAR = [-8.9, 76.4];
/** where the arrow of the first mission points, and what he sees of it */
const lead = (w) => w.p.evaluate(() => {
  const { mmo, game } = window.one, q = mmo.quests.find((x) => x.id === mmo.followed) ?? mmo.quests.find((x) => x.at); if (!q?.at) return null; const p = game.hero.pos, at = mmo.road(q.at)?.at ?? q.at, far = (a) => Math.hypot(a.x - p.x, a.z - p.z);
  return { id: q.id, at: { x: at.x, y: at.y, z: at.z }, goal: { x: q.at.x, y: q.at.y, z: q.at.z }, left: far(q.at) };
});
const arrow = (w) => w.p.evaluate(() => { const all = [...document.querySelectorAll('.goal')].map((e) => e.getBoundingClientRect()).filter((r) => r.width); return { many: all.length, inside: all.length > 0 && all.every((r) => r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight) }; });
export default [
  ['where he begins', 150, async (w) => {
    if (!(await w.open('?city=city'))) return; await w.wait(2500); const v = await w.is(); w.check('he stands at the first place', Math.hypot(v.x - FIRST[0], v.z - FIRST[1]) < 1.5 && Math.abs(v.y - 250) < 0.3, w.text(v));
    const l = await lead(w), a = await arrow(w); w.check('the first arrow leads to the car', !!l && Math.hypot(l.goal.x - CAR[0], l.goal.z - CAR[1]) < 6, JSON.stringify(l)); w.check('and stands in the picture without a turn of the head', a.inside, JSON.stringify(a));
  }],
  ['to the car', 150, async (w) => {
    const end = Date.now() + 90_000; let l = await lead(w), v = await w.is(), still = Date.now(), low = v.y;
    while (l && l.left > 2.5 && Date.now() < end) {
      const to = l.at; await w.e.walk(to.x, to.z, 0.3, 4, { flat: true, until: async () => { const n = await lead(w); return !n || Math.hypot(n.at.x - to.x, n.at.z - to.z) > 0.6; } });
      const n = await w.is(); low = Math.min(low, n.y); if (Math.hypot(n.x - v.x, n.z - v.z) > 1) { v = n; still = Date.now(); } else if (Date.now() - still > 10_000) break; l = await lead(w);
    }
    const n = await w.is(); w.check('he comes to the car by the arrow alone', !!l && l.left <= 2.5, `${w.text(n)} ${JSON.stringify(l)}`); w.check('and falls nowhere on the way', low > 248, `lowest ${low.toFixed(1)}`);
    const u = await w.until((q) => q.use === 'Get in', 15); w.check('there he can get in', u.use === 'Get in', w.text(u));
  }],
];
