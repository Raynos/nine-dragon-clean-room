// The Windows Still Dark, its last part, by somebody who knows nothing but the arrow: from Mr Chiu's rail to the first door, from there to the next, and at last to his own, all on foot. Behind each
// door he does what is to be done there (four-front-doors.mjs). He is given his life back all along, for it is the way that is asked about and not the fights on it. The arrow goes to the nearest
// home that is still dark: which one that is, is its own affair. Each part can be played by itself: then the homes before it have their lamps by script, and he stands before the last of them.
import { answers, bulb, chair, goes, meter, now, onFoot, pic, RAIL, ready, ROOMS, short, talks } from './four-front-doors.mjs';
export const save = 'after-mission-6', as = { level: 20, coins: 600 }, url = '?city=city';

const GAME = 'three-front-doors', HOMES = ['the old woman', 'the family', 'the man with the stick', 'Mr Chiu'], PLAYS = [meter, bulb, chair], ORDER = [2, 0, 1];
const lead = (w) => w.p.evaluate(() => {
  const { mmo, game } = window.one, q = mmo.quests.find((x) => /Windows Still Dark/.test(x.name)); if (!q?.at) return null; if (mmo.followed !== q.id) mmo.followed = q.id; game.fight.fighter.hp = game.fight.fighter.maxHp;
  const p = game.hero.pos, r = mmo.road(q.at), at = r?.at ?? q.at, far = (a) => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z);
  return { at: { x: at.x, y: at.y, z: at.z }, road: !!r, long: r ? Math.round(r.long) : null, name: r?.name ?? '', goal: [q.at.x, q.at.y, q.at.z].map((v) => +v.toFixed(1)), left: far(q.at), here: mmo.area?.name ?? '' };
});
/** the middle of the washers' cage at its upper stop (src/districts/kite-lift/where.ts) */ const CAGE = [170, 395.1, -83.6];
/** the way there by the floors, from corner to corner, when straight on has brought him nowhere */
const round = (w, to) => w.p.evaluate((q) => { const g = window.one.game, way = (g.fight.nav.far ?? g.fight.nav).path(g.hero.pos, q, 60_000) ?? []; return [...way.slice(0, 6).map((c) => ({ x: c.x, y: c.y, z: c.z })), ...(way.length > 6 ? [] : [q])]; }, to);
/** After the arrow till its goal is no farther than a step. (Straight at what it points at; and if that has got him nowhere for 8 s he looks for the way
 *  round, as somebody does who sees the stair and its railing: he ran against the rail of the Foundry's stairhead, or past the foot of a flight on to the gallery beside it.) What it says each time another street begins */
const follows = async (w, secs) => {
  const end = Date.now() + secs * 1000; let l = await lead(w); for (let i = 0; i < 40 && !l?.road; i++) { await w.wait(250); l = await lead(w); } let been = '', was = await w.is(), still = Date.now(), lost = 0; /** the arrow's last corners, and where he was then */ const trail = []; /** where it has pointed, and since when */ let same = l.at, told = Date.now(); /** the shortest way still to go so far, and since when */ let best = l.long, since = Date.now(); if (!w.check('the arrow has a way on foot', !!l?.road, `${JSON.stringify(l)}${l ? '' : await w.p.evaluate(() => JSON.stringify(window.one.mmo.quests.map((q) => [q.id, q.name, !!q.at])))}`)) return false; await pic(w, `the arrow in ${l.here}`);
  while (l && l.left > 1.2 && Date.now() < end) {
    if (!l.road && l.left > 12) lost++; if (l.here !== been) { been = l.here; w.say(`   ${l.here || 'nowhere'}: ${l.long} m on foot, by way of ${l.name || 'nothing more'}`, w.text(await w.is())); }
    const to = l.at, begun = Date.now(); { const { x, y, z, st } = await w.is(); trail.push(`${((Date.now() - end) / 1000 + secs).toFixed(0)} s: ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)} ${st}, to ${to.x.toFixed(1)} ${to.y.toFixed(1)} ${to.z.toFixed(1)}`); if (y < was.y - 8) w.say(`   he has fallen, or been led down: ${trail.slice(-14).join(' | ')}`); } if ((await w.is()).st === 'hang') { await w.key('ShiftLeft', 80); await w.wait(700); }
    if (Math.hypot(to.x - same.x, to.y - same.y, to.z - same.z) > 0.6) {
      /* (before a flight right on to the corner at its foot: 20 cm beside its middle he slid past the end of the railing) */ const v = await w.is();
      if (Math.abs(to.y - same.y) > 1 && Math.abs(v.y - same.y) < 1 && Math.hypot(v.x - same.x, v.z - same.z) < 2) await w.e.walk(same.x, same.z, 0.1, 2, { flat: true }); same = to;
    }
    if (l.long < best - 3) { best = l.long; since = Date.now(); }
    /* (out of the washers' cage by its gate, and only then after the arrow: slantwise he ran into its corner, and rode down again) */ if (Math.hypot((await w.is()).x - CAGE[0], (await w.is()).z - CAGE[2]) < 1.3 && Math.abs((await w.is()).y - CAGE[1]) < 0.4) { await w.e.walk(CAGE[0], CAGE[2] - 3.4, 0.3, 4, { flat: true }); l = (await lead(w)) ?? l; continue; }
    const lost8 = Date.now() - since > 8000, by = lost8 ? await round(w, to) : [to];
    for (const c of by) { await w.e.walk(c.x, c.z, 0.15, 4, { flat: true, until: async () => { if (lost8) return false; const n = await lead(w); return !n || Math.hypot(n.at.x - to.x, n.at.y - to.y, n.at.z - to.z) > 0.6; } }); if (Date.now() - begun > 12_000) break; }
    if (Date.now() === begun) await w.wait(100); if (Date.now() - told > 30_000) { told = Date.now(); w.say(`   ${l.long} m still`, trail.at(-1)); }
    const v = await w.is(); if (Math.hypot(v.x - was.x, v.y - was.y, v.z - was.z) > 1.5) { was = v; still = Date.now(); } else if (Date.now() - still > 12_000) { await pic(w, 'he stands still'); return w.check('the arrow never leaves him standing', false, `${w.text(v)}; it points at ${to.x.toFixed(1)}, ${to.y.toFixed(1)}, ${to.z.toFixed(1)}; its goal ${l.goal}. Before that: ${trail.slice(-14).join(' | ')}`); }
    l = await lead(w);
  }
  if (lost) w.say(`   ${lost} times there was no way on foot to go by`); return w.check('he has come where it leads', !!l && l.left <= 2.5, `${l?.left.toFixed(1)} m from ${l?.goal}; ${w.text(await w.is())}`);
};
/** the door he stands before */
const at = async (w) => { const { at: [x, y, z] } = await now(w); return ROOMS.findIndex(([, high, , , a, b]) => Math.hypot(a - x, high - 3 - y, b - z) < 3.5); };
/** by script, for a part that begins by itself: so many homes have their lamps, and he stands before the last of them */
const begins = async (w, n) => {
  if (!(await w.p.evaluate(() => !!window.one).catch(() => false)) && !(await w.open())) return false; if ((await now(w)).homes.length === n && (n || (await now(w)).step === 'doors')) return true; const lit = ORDER.slice(0, n); await ready(w, n === 3 ? 'own' : 'doors');
  await w.p.evaluate(([g, l]) => { window.one.visit.won.fallen[g] = l; }, [GAME, lit]); await w.again(`${n} homes have their lamps`); if (n) { const [, y, , , x, z] = ROOMS[lit[n - 1]]; await w.put([x, y - 2.95, z], 0, 9000); } else await w.put([RAIL[0] - 1.1, RAIL[1], RAIL[2]], 1.6, 6000); return true;
};
const home = (n) => async (w) => { if (!(await begins(w, n - 1))) return; onFoot(async () => true); if (!(await follows(w, 560))) return; const d = await at(w); if (!w.check(`home ${n} of 3 is ${HOMES[d]}`, d >= 0 && d < 3 && !(await now(w)).homes.includes(d), short(await now(w)))) return; await PLAYS[d](w); const q = await now(w); w.check(`${n} of 3 have their lamps`, q.homes.length === n, short(q)); };

export default [
  ['asks', 120, async (w) => { if (!(await w.open())) return; await ready(w, 'round'); await w.put([RAIL[0] - 3.5, RAIL[1], RAIL[2] + 0.6], 1.6, 3000); await goes(w, 'to him', [RAIL[0] - 1.1, RAIL[2]], 0.5); await talks(w, 'he asks him along', (q) => q.step === 'doors' && !q.talking); }],
  ['first', 700, home(1)], ['second', 700, home(2)], ['third', 700, home(3)],
  ['own', 700, async (w) => { if (!(await begins(w, 3))) return; onFoot(async () => true); if (!(await follows(w, 560))) return; w.check('it is his own', (await at(w)) === 3, short(await now(w))); await answers('on', 1)(w); }],
];
