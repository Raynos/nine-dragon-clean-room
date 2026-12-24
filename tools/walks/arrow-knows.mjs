// Does the arrow know the way, the whole way, to where each step of the missions 14 to 20 waits for him? (Mission 17 began on a roof nobody can walk to, and the arrow pointed through the air.)
// Every step from a save of its own, from the travel stop nearest to its goal and from where the step before it was: he is set along the floors to whatever the arrow shows, at most 2.5 m at a time,
// and at each place the next one has to be one that the floors know from there, on foot or by a drop. The page's own floors are asked, for its railings and gates shut some of the baked ones.
import { BEGINS } from '../zone/mission-kit.mjs';
import './left-arm.mjs';
import './supper.mjs';
import './their-windows.mjs';
import './the-cut.mjs';
import './quiet.mjs';
import './the-last-day.mjs';
import './both-hands.mjs';
const HANDS1 = 'tests/one/m1-keys.ts'; export const brings = [HANDS1];
const PAGE = (quest, step) => `?city=city&new=1&stories=all&from=${quest}.${step}`, /** m: a goal so near is reached */ THERE = 4, /** he is led to a corner by that much more than the straight line at most */ ROUND = 2.2, LOOKS = 500;

/** (in the page) the goal of the step, and the travel stops nearest to it */
const asks = (quest) => { const o = window.one, q = o.visit.quests, s = o.mmo.city?.stops ?? [], t = o.mmo.quests?.find?.((x) => x.id === quest), goal = t?.at ?? null, far = (a) => Math.hypot(a.x - goal.x, a.y - goal.y, a.z - goal.z), marks = goal ? s.map((x) => ({ id: x.id, at: o.game.marks[x.id]?.at ?? x.at })).filter((x) => x.at).sort((a, b) => far(a.at) - far(b.at)) : []; return { step: q.step(quest)?.id ?? null, goal: goal && { ...goal }, says: t?.lines?.map?.((l) => l.text ?? l).join(' / ') ?? '', stop: marks[0] ? { id: marks[0].id, at: { ...marks[0].at }, m: far(marks[0].at) } : null }; };
/** (in the page) one step after the arrow: how far it is to what it shows, whether the floors know a way there, and he is set 2.5 m on along it */
const next = ({ round, quest }) => {
  const o = window.one, h = o.game.hero, nav = o.game.fight.nav.far ?? o.game.fight.nav, t = o.mmo.quests.find((x) => x.id === quest)?.at, r = t && o.mmo.roads.find((x) => Math.hypot(x.goal.x - t.x, x.goal.y - t.y, x.goal.z - t.z) < 1), f = o.game.fight.fighter; f.hp = f.maxHp; if (!r) return { none: true, at: { ...h.pos } };
  const p = { ...h.pos }, gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), left = gap(p, r.goal), a = nav.nearest(p, 2), b = nav.nearest(r.at, 2.5), way = a && b ? nav.path(a, b) : null, straight = gap(p, r.at);
  let long = 0, was = a; for (const c of way ?? []) { long += gap(was, c); was = c; } const good = !!way?.length && long <= straight * round + 4;
  let rest = 2.5, on = a ?? p; for (const c of way ?? []) { const d = gap(on, c); if (d >= rest) { on = { x: on.x + (c.x - on.x) * rest / d, y: on.y + (c.y - on.y) * rest / d, z: on.z + (c.z - on.z) * rest / d }; rest = 0; break; } on = c; rest -= d; if (rest < .3) break; }
  if (good) { const q = nav.nearest(on, 1.5) ?? on; h.teleport({ x: q.x, y: q.y + .05, z: q.z }, h.facing); } return { at: p, to: { ...r.at }, goal: { ...r.goal }, left, foot: r.long, straight, long: way ? long : null, good, name: r.name ?? '' };
};
const xyz = (v) => `${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)}`;
async function follows(w, quest, what, from) {
  for (let n = 0; n < 8; n++) { await w.put([from.x, from.y + .1, from.z], 0, 2500); const v = await w.is(); if (Math.abs(v.y - from.y) < 1.5) break; /* (the ground wasn't in yet, and he fell) */ } let air = 0, best = Infinity, least = Infinity, stands = 0, s = null, first = null;
  for (let i = 0; i < LOOKS; i++) {
    s = await w.p.evaluate(next, { round: ROUND, quest }); if (s.none) { await w.wait(400); if (++stands > 12) return w.check(`${what}: there is an arrow`, false, `at ${xyz(s.at)}`); continue; }
    if (s.left < THERE) return w.check(`${what}: the arrow leads the whole way`, true, `${i} looks, from ${xyz(from)} to ${xyz(s.goal)}`);
    // (the way is asked anew when he has left it: that takes it a moment)
    air = s.good ? 0 : air + 1; if (air === 1) first = s; if (air > 8) return w.check(`${what}: the arrow leads the whole way`, false, `at ${xyz(s.at)} it points at ${xyz(s.to)}, ${s.straight.toFixed(0)} m off, ${s.long === null ? 'and the floors know no way there' : `${s.long.toFixed(0)} m on foot`}; goal ${xyz(s.goal)} ${s.name}; first at ${xyz(first.at)}`);
    /* (by the metres on foot too: a way round takes him no nearer to the goal for 200 m and more, and was called to and fro) */ const on = s.left < best - .5 || s.foot < least - .5; best = Math.min(best, s.left); least = Math.min(least, s.foot);
    if (on) stands = 0; else if (++stands > 90) return w.check(`${what}: the arrow leads the whole way`, false, `to and fro at ${xyz(s.at)}, ${s.left.toFixed(0)} m from the goal ${xyz(s.goal)}, ${s.foot.toFixed(0)} m on foot, at the least ${least.toFixed(0)}, shown ${xyz(s.to)} ${s.name}`);
    await w.wait(s.good ? 330 : 500);
  }
  return w.check(`${what}: the arrow leads the whole way`, false, `after ${LOOKS} looks still ${s.left.toFixed(0)} m off, at ${xyz(s.at)}, shown ${xyz(s.to)}`);
}
const part = (quest) => [quest, 1500, async (w) => {
  // (a beat he is in the middle of is waited for where it goes on: written into the open page, for the page opened with it would play it at once)
  const seen = new Set(), rows = Object.values(BEGINS[quest] ?? {}).filter(([, beat, at]) => { const k = `${at}`; return beat && !seen.has(k) && seen.add(k); }); let before = null; w.say(`   ${rows.length} places`);
  for (const [step, beat] of [[rows[0]?.[0] ?? '', null], ...rows]) {
    if (!(await w.open(PAGE(quest, step)))) continue; if (beat) await w.p.evaluate(([q, b]) => { window.one.visit.file.mine.live.get('beat').at[q] = b; }, [quest, beat]); await w.wait(3000);
    const name = `${quest} ${step} ${beat ?? 'from its beginning'}`; let it = await w.p.evaluate(asks, quest); for (let n = 0; n < 20 && !it.goal; n++) { await w.wait(500); it = await w.p.evaluate(asks, quest); }
    if (!w.check(`${name}: it has a goal in the city`, !!it.goal && (!step || it.step === step), JSON.stringify(it))) continue; if (before && Math.hypot(before.x - it.goal.x, before.y - it.goal.y, before.z - it.goal.z) < 1) continue;
    if (it.stop) await follows(w, quest, `${name}, from the stop ${it.stop.id}`, it.stop.at); if (before) await follows(w, quest, `${name}, from the place before`, before); before = it.goal;
  }
}];
/** where a player on foot stood on 24 December 2026 and the arrow pointed through a wall, over his head, at his own feet or nowhere: [who saw it in, quest, place] */
const LOST = [['m19', [158.7, 64, 154.4]], ['m19', [162, 64, 88.8]], ['m19', [130.1, 72.7, 39]], ['m19', [57.5, 250, 143.4]], ['m15', [-178.5, 337.8, -69.7]], ['m15', [-47.1, 250, 144]], ['m15', [-167.5, 253.1, -54]]];
const lost = ['lost', 600, async (w) => {
  let open = ''; for (const [quest, [x, y, z]] of LOST) {
    if (open !== quest) { if (!(await w.open(PAGE(quest, '')))) continue; open = quest; await w.wait(3000); } for (let k = 0; k < 8; k++) { await w.put([x, y + .1, z], 0, k ? 2500 : 200); if (Math.abs((await w.is()).y - y) < 1.5) break; }
    // (at once something true, and in some seconds the way itself, though he doesn't stand still)
    await w.wait(1200); const soon = await w.p.evaluate(next, { round: ROUND, quest }); let s = soon, n = 0; for (; n < 24 && !s.good; n++) { await w.wait(500); s = await w.p.evaluate(next, { round: ROUND, quest }); }
    w.say(`   after 1.2 s: ${soon.none ? 'none' : `${xyz(soon.to)}, ${soon.straight.toFixed(0)} m off${soon.good ? '' : ', no way there on the floors'}`}`); if (!w.check(`${quest}, lost at ${x}, ${y}, ${z}: the arrow shows a corner that the floors know`, s.good === true, s.none ? 'no arrow' : `after ${(1.2 + n / 2).toFixed(1)} s, ${xyz(s.to)}`)) continue; await follows(w, quest, `${quest}, lost at ${x}, ${y}, ${z}`, s.at);
  }
}];
/** mission 1, between the two cars over the city: the arrow showed the new player the way round by the Night Market, 370 m, with the brake 2 m from him */
const over = ['gap', 420, async (w) => {
  // (played from the lookout, as in one-hand.mjs: a save put there from outside is not gone on with)
  if (!(await w.open('?city=city'))) return; await w.put([-8.9, 249.05, 76.4], w.SOUTH + Math.PI, 1500); const v = await w.until((q) => q.use === 'Get in', 30); if (!w.check('one can get in', v.use === 'Get in', w.text(v))) return; await w.key('KeyE');
  await w.p.evaluate(async (at) => { window.him = (await import(at)).plays(); }, w.brings[HANDS1]); let t = {}; for (let k = 0; k < 1500 && t.beat !== 'gap' && !t.broke; k++) { await w.wait(200); t = await w.p.evaluate(() => window.him.told()); } await w.p.evaluate(() => window.him.stop()); if (!w.check('he comes to the gap', t.beat === 'gap', JSON.stringify(t))) return; await w.wait(600);
  const looks = () => w.p.evaluate(() => { const o = window.one, p = o.game.hero.pos, to = o.playing?.to, r = o.mmo.roads[0]; return { beat: o.visit.file.mine.live.get('beat').at.m1, p: { ...p }, to: to && { ...to }, at: r && { ...r.at }, long: r?.long, off: to && Math.hypot(p.x - to.x, p.y - to.y, p.z - to.z) }; });
  for (const where of ['at the gap', 'on the other car']) {
    if (where !== 'at the gap') { const { to } = await looks(); if (!to) { w.check('mission 1 goes on at the gap', false, 'nothing is played'); return; } await w.put([to.x - 1.2, to.y, to.z - 1.2], 0, 1500); } const s = await looks();
    w.check(`mission 1, ${where}: the arrow points straight at what he is sent to`, s.beat === 'gap' && !!s.to && !!s.at && Math.hypot(s.at.x - s.to.x, s.at.y - s.to.y, s.at.z - s.to.z) < 0.5 && /* (he may still be on his way over, and the metres are counted four times a second) */ Math.abs(s.long - s.off) < 5, JSON.stringify(s));
  }
}];
export default [['the page', 120, async (w) => { await w.open('?city=city'); }], ...['m14', 'm15', 'm16', 'm17', 'm18', 'm19', 'm20'].map(part), lost, over];
