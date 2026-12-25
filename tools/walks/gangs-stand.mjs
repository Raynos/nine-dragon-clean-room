// Whoever can be seen from near, or has noticed him, must be drawn: a body that is made in pieces beside the page may only be missing for one who is far off or out of sight (src/yard/spare.ts).
// On foot, at the gangs round four travel stops: he comes to stand near each one with his back to it, turns round, and runs at it. In every picture each man within 25 m is looked at.
export const save = 'after-mission-6', as = { level: 18, coins: 300 };
const STOPS = ['night-market/stop', 'black-streets/stop', 'four-towers/stop', 'kite-roofs/stop'], NEAR = 25, MOST = 0.15;

/** in every picture: who is missing though he should stand there, since when, and how long in the end */
const watches = () => {
  if (window.hisGangs) return; const it = window.hisGangs = { looks: 0, men: 0, seen: 0, gaps: [], now: new Map() };
  const look = () => {
    requestAnimationFrame(look); const g = window.one?.game, f = g?.fight; if (!f?.foes || window.one.veiled) return; it.looks++; const h = f.hero.pos, t = performance.now(), here = new Set();
    for (const m of f.foes) {
      const d = Math.hypot(m.pos.x - h.x, m.pos.y - h.y, m.pos.z - h.z); if (!m.alive || d > NEAR_M) continue; it.men++; const sees = f.seesAt(m.pos); if (!sees && !m.awake && !m.act && !m.struck) continue; it.seen++; here.add(m);
      const own = g.worn.get(m), group = own ? own.group : g.foes.get(m)?.body.group, stands = !!group?.parent && group.visible;
      if (!stands && !it.now.has(m)) it.now.set(m, { t, who: `${m.name ?? m.kind?.id} ${m.id}`, d: +d.toFixed(1), awake: !!m.awake, sees, all: f.foes.length, roams: !!g.hero.roams });
      if (stands && it.now.has(m)) { const was = it.now.get(m); it.now.delete(m); it.gaps.push({ ...was, secs: (t - was.t) / 1000, came: true }); }
    }
    for (const [m, was] of it.now) if (!here.has(m)) { it.now.delete(m); it.gaps.push({ ...was, secs: (t - was.t) / 1000, came: false }); }
  };
  look();
};
const told = (w) => w.p.evaluate(() => { const { looks, men, seen, gaps, now } = window.hisGangs, t = performance.now(); return { looks, men, seen, gaps: [...gaps, ...[...now.values()].map((q) => ({ ...q, secs: (t - q.t) / 1000, came: false }))].sort((a, b) => b.secs - a.secs) }; });

/* (opened anew each time: nobody travels while a gang is after him. The first part is always played, whatever is asked for) */
export default [['open', 90, (w) => w.open()], ...STOPS.map((stop) => [stop.split('/')[0], 200, async (w) => {
  if (!(await w.open())) return; if (!(await w.arrives(stop))) return; await w.p.evaluate(`{ const NEAR_M = ${NEAR}; (${watches})(); }`); const from = await told(w), seen = new Set();
  // (its camps, the nearest first, and three places round each where one can stand, 9 to 20 m from its men)
  const camps = await w.p.evaluate(() => { const { fight, hero } = window.one.game, h = hero.pos, all = [...fight.dens.live.values()].map(({ den }) => den).filter((d) => d.foes?.length), out = [];
    for (const den of all) { const at = den.foes[0].at; if (Math.hypot(at.x - h.x, at.y - h.y, at.z - h.z) > 90) continue; const spots = []; for (let k = 0; k < 12 && spots.length < 3; k++) { const a = k * 2.4, r = 9 + (k % 4) * 3.5, p = fight.nav.nearest({ x: at.x + Math.sin(a) * r, y: at.y, z: at.z + Math.cos(a) * r }, 2); if (p && Math.abs(p.y - at.y) < 3) spots.push([p.x, p.y + 0.05, p.z]); } out.push({ id: den.id, at, spots, far: Math.hypot(at.x - h.x, at.z - h.z) }); }
    return out.sort((a, b) => a.far - b.far).slice(0, 5); });
  w.say('   camps:', camps.map((c) => `${c.id} (${c.spots.length})`).join(', ')); if (!w.check('there are camps to come near to', camps.some((c) => c.spots.length), `${camps.length}`)) return;
  for (const { id, at, spots } of camps) for (const [x, y, z] of spots) {
    await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); const to = Math.atan2(at.x - x, at.z - z); await w.put([x, y, z], to + Math.PI, 900);
    await w.p.evaluate((f) => { window.one.game.cam.yaw = f + Math.PI; }, to); await w.wait(700); await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(1200); await w.p.keyboard.up('ShiftLeft'); await w.p.keyboard.up('KeyW'); await w.wait(500);
    if ((await w.is(id)).men > 0) seen.add(id);
  }
  const is = await told(w), gaps = is.gaps.filter((g) => g.secs > MOST); w.say(`   ${is.looks - from.looks} pictures, ${is.men - from.men} times a man within ${NEAR} m, ${is.seen - from.seen} times one who must be drawn; ${seen.size} camps had men; ${is.gaps.length} times one was missing, at most ${(is.gaps[0]?.secs ?? 0).toFixed(2)} s`);
  w.check('men stood there to be looked at', is.seen - from.seen > 100, `${is.seen - from.seen}`); w.check(`nobody he can see is missing for more than ${MOST} s`, !gaps.length, `${gaps.length}: ${JSON.stringify(gaps.slice(0, 6))}`);
}])];
