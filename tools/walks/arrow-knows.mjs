// Does the arrow know the way, the whole way, to where each step of the missions 14 to 20 waits for him? (Mission 17 began on a roof nobody can walk to, and the arrow pointed through the air.)
// Every step from a save of its own, from the travel stop nearest to its goal and from where the step before it was: he is set along the floors to whatever the arrow shows, at most 2.5 m at a time,
// and at each place the next one has to be one that the floors know from there, on foot or by a drop. The page's own floors are asked, for its railings and gates shut some of the baked ones.
const PAGE = (quest, step) => `?city=city&stories=all&from=${quest}.${step}`, /** m: a goal so near is reached */ THERE = 4, /** he is led to a corner by that much more than the straight line at most */ ROUND = 2.2, LOOKS = 260;

/** (in the page) the goal of the step, and the travel stops nearest to it */
const asks = (quest) => { const o = window.one, q = o.visit.quests, r = o.mmo.roads.find((x) => x), s = o.mmo.city?.stops ?? [], t = o.mmo.quests?.find?.((x) => x.id === quest), goal = r?.goal ?? t?.at ?? null, far = (a) => Math.hypot(a.x - goal.x, a.y - goal.y, a.z - goal.z), marks = goal ? s.map((x) => ({ id: x.id, at: o.game.marks[x.id]?.at ?? x.at })).filter((x) => x.at).sort((a, b) => far(a.at) - far(b.at)) : []; return { step: q.step(quest)?.id ?? null, goal: goal && { ...goal }, says: t?.lines?.map?.((l) => l.text ?? l).join(' / ') ?? '', stop: marks[0] ? { id: marks[0].id, at: { ...marks[0].at }, m: far(marks[0].at) } : null }; };
/** (in the page) one step after the arrow: how far it is to what it shows, whether the floors know a way there, and he is set 2.5 m on along it */
const next = ({ round }) => {
  const o = window.one, h = o.game.hero, nav = o.game.fight.nav.far ?? o.game.fight.nav, r = o.mmo.roads[0], f = o.game.fight.fighter; f.hp = f.maxHp; if (!r) return { none: true, at: { ...h.pos } };
  const p = { ...h.pos }, gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), left = gap(p, r.goal), a = nav.nearest(p, 2), b = nav.nearest(r.at, 2.5), way = a && b ? nav.path(a, b) : null, straight = gap(p, r.at);
  let long = 0, was = a; for (const c of way ?? []) { long += gap(was, c); was = c; } const good = !!way?.length && long <= straight * round + 4;
  let rest = 2.5, on = a ?? p; for (const c of way ?? []) { const d = gap(on, c); if (d >= rest) { on = { x: on.x + (c.x - on.x) * rest / d, y: on.y + (c.y - on.y) * rest / d, z: on.z + (c.z - on.z) * rest / d }; rest = 0; break; } on = c; rest -= d; if (rest < .3) break; }
  if (good) { const q = nav.nearest(on, 1.5) ?? on; h.teleport({ x: q.x, y: q.y + .05, z: q.z }, h.facing); } return { at: p, to: { ...r.at }, goal: { ...r.goal }, left, straight, long: way ? long : null, good, name: r.name ?? '' };
};
const xyz = (v) => `${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)}`;
async function follows(w, what, from) {
  await w.put([from.x, from.y + .1, from.z], 0, 2500); await w.wait(2500); let air = 0, best = Infinity, stands = 0, s = null, first = null;
  for (let i = 0; i < LOOKS; i++) {
    s = await w.p.evaluate(next, { round: ROUND }); if (s.none) { await w.wait(400); if (++stands > 12) return w.check(`${what}: there is an arrow`, false, `at ${xyz(s.at)}`); continue; }
    if (s.left < THERE) return w.check(`${what}: the arrow leads the whole way`, true, `${i} looks, from ${xyz(from)} to ${xyz(s.goal)}`);
    // (the way is asked anew when he has left it: that takes it a moment)
    air = s.good ? 0 : air + 1; if (air === 1) first = s; if (air > 8) return w.check(`${what}: the arrow leads the whole way`, false, `at ${xyz(s.at)} it points at ${xyz(s.to)}, ${s.straight.toFixed(0)} m off, ${s.long === null ? 'and the floors know no way there' : `${s.long.toFixed(0)} m on foot`}; goal ${xyz(s.goal)} ${s.name}; first at ${xyz(first.at)}`);
    if (s.left < best - .5) { best = s.left; stands = 0; } else if (++stands > 90) return w.check(`${what}: the arrow leads the whole way`, false, `to and fro at ${xyz(s.at)}, ${s.left.toFixed(0)} m from the goal ${xyz(s.goal)}, shown ${xyz(s.to)} ${s.name}`);
    await w.wait(s.good ? 330 : 500);
  }
  return w.check(`${what}: the arrow leads the whole way`, false, `after ${LOOKS} looks still ${s.left.toFixed(0)} m off, at ${xyz(s.at)}, shown ${xyz(s.to)}`);
}
const part = (quest) => [quest, 1500, async (w) => {
  if (!(await w.open(PAGE(quest, '')))) return; const steps = await w.p.evaluate((q) => window.one.visit.quests.book.get(q).steps.map((s) => s.id), quest); let before = null;
  for (const [i, step] of steps.entries()) {
    if (i) if (!(await w.open(PAGE(quest, step)))) continue; await w.wait(3000); let it = await w.p.evaluate(asks, quest); for (let n = 0; n < 20 && !it.goal; n++) { await w.wait(500); it = await w.p.evaluate(asks, quest); }
    if (!w.check(`${quest} ${step}: it has a goal in the city`, !!it.goal && it.step === step, JSON.stringify(it))) continue; w.say(`   ${it.says}`);
    if (it.stop) await follows(w, `${quest} ${step}, from the stop ${it.stop.id}`, it.stop.at);
    if (before && Math.hypot(before.x - it.goal.x, before.y - it.goal.y, before.z - it.goal.z) > 6) await follows(w, `${quest} ${step}, from the step before`, before); before = it.goal;
  }
}];
export default [['the page', 120, async (w) => { await w.open('?city=city'); }], ...['m17', 'm14', 'm15', 'm16', 'm18', 'm19', 'm20'].map(part)];
