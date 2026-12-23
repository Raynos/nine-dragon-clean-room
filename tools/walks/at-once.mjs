// Whoever comes to a gang finds it there in the first picture he sees: by a travel stop, out of a door, and with the page opened anew. Nobody may step out of
// the air before his eyes. It looks at every picture, and names whoever is suddenly there.
export const save = 'after-mission-6', as = { level: 6, coins: 300 };
/** in the page: every picture, who is new in it since it grew light, though he looks that way and nothing hides the place (whoever walks in from the edge may) */
const watch = () => {
  if (window.seenOf) return; const S = (window.seenOf = { pops: [], light: 0, known: new Set() }); let last = performance.now();
  const look = () => {
    requestAnimationFrame(look); const now = performance.now(), dt = (now - last) / 1000; last = now; const g = window.one?.game, f = g?.fight, black = document.getElementById('black'), first = document.getElementById('first'); if (!f) return;
    const dark = (black && Number(getComputedStyle(black).opacity) > 0.6) || (first && !first.classList.contains('gone')); if (dark) { S.light = 0; S.known.clear(); return; }
    const h = g.hero.pos; for (const m of f.foes) if (m.alive && m.den && !S.known.has(m)) { S.known.add(m); const d = Math.hypot(m.pos.x - h.x, m.pos.y - h.y, m.pos.z - h.z); if (S.light > 0.25 && d < 45 && !m.race && f.seesAt(m.pos)) S.pops.push(`${m.den} ${d.toFixed(0)} m from him, ${S.light.toFixed(1)} s after it grew light`); }
    S.light += dt;
  }; look();
};
/** the camps within 45 m: how many men each has, and what is missing where he looks */
const camps = () => { const { game } = window.one, h = game.hero.pos, f = game.fight; return [...f.dens.live.values()].map((d) => ({ id: d.den.id, men: d.foes.filter((x) => x.alive).length, of: d.den.foes.length, d: Math.min(...d.den.foes.map((x) => Math.hypot(x.at.x - h.x, x.at.y - h.y, x.at.z - h.z))), sees: d.den.foes.some((x) => f.seesAt(x.at)), waits: !!d.den.waits?.() })).filter((d) => d.d < 45); };
const text = (all) => all.map((c) => `${c.id} ${c.men} of ${c.of}, ${c.d.toFixed(0)} m${c.sees ? ', he looks there' : ''}${c.waits ? ', held back' : ''}`).join('; ') || 'no gang within 45 m';
/** what is there now and 4 s later: nobody new before his eyes, and no gang away where he looks */
const holds = async (w, what) => {
  const now = await w.p.evaluate(camps); if (now.some((c) => c.men && c.men < c.of)) w.say('   not all of them:', JSON.stringify(await w.p.evaluate((ids) => ids.map((id) => { const { fight } = window.one.game, d = fight.dens.live.get(id); return { id, dead: [...d.dead], at: d.foes.map((x) => [x.place, x.st, +x.pos.y.toFixed(1)]), posts: d.den.foes.map((x) => [x.own?.id ?? x.variant ?? x.kind, +x.at.x.toFixed(1), +x.at.y.toFixed(1), +x.at.z.toFixed(1), !!fight.nav.nearest(x.at, 1)]) }; }), now.filter((c) => c.men && c.men < c.of).map((c) => c.id)))); await w.wait(4000); const then = await w.p.evaluate(camps), pops = await w.p.evaluate(() => window.seenOf?.pops.splice(0) ?? []);
  w.say(`   ${what}: ${text(now)}`); if (text(then) !== text(now)) w.say(`   4 s later: ${text(then)}`);
  w.check(`${what}: nobody steps out of the air`, !pops.length, pops.join('; ')); const gone = then.filter((c) => c.sees && !c.men && c.d < 35); w.check(`${what}: every gang is there where he looks`, !gone.length, text(gone));
};

export default [
  ['travel', 700, async (w) => {
    if (!(await w.open())) return; await w.p.evaluate(watch); await holds(w, 'the page opens');
    for (const stop of await w.p.evaluate(() => { const seen = new Set(); return window.one.mmo.city.stops.filter((s) => !seen.has(s.district) && seen.add(s.district)).map((s) => s.id); })) { if (!(await w.arrives(stop))) continue; await w.p.evaluate(watch); await holds(w, stop); }
  }],
  ['page', 200, async (w) => {
    // 14 m before the gang and looking at it, outside of its ground, so that nobody fights him: then the page is closed and opened again there
    for (const [id, stop] of [['west-market.toll', 'west-market/stop'], ['kitchen-line.tap', 'kitchen-line/stop'], ['white-wards.list', 'white-wards/travel']]) {
      if (!(await w.arrives(stop))) continue; const at = await w.p.evaluate((q) => { const d = window.one.game.fight.dens.live.get(q)?.den, m = d?.foes[0].at; return m ? { m: [m.x, m.y, m.z], box: d.box } : null; }, id); if (!w.check(`${id} is known there`, at)) continue;
      const from = await w.p.evaluate(({ m: [x, y, z], box }) => { const { fight } = window.one.game, nav = fight.nav; for (const far of [14, 17, 20, 11]) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, p = nav.nearest({ x: x + Math.sin(a) * far, y, z: z + Math.cos(a) * far }, 1); if (p && !(p.x > box.min.x - 1 && p.x < box.max.x + 1 && p.z > box.min.z - 1 && p.z < box.max.z + 1) && nav.lineClear(p, { x, y, z })) return { at: [p.x, p.y, p.z], facing: a + Math.PI }; } return null; }, at);
      if (!w.check('there is a place before them', from)) continue; await w.put(from.at, from.facing, 1500); await w.p.evaluate(watch); await holds(w, `${id}, set down before them`); await w.again(`before ${id}`); await w.p.evaluate(watch); await holds(w, `${id}, the page opened again`);
    }
  }],
  ['door', 90, async (w) => {
    if (!(await w.arrives('red-door/stop'))) return; const m = await w.p.evaluate(() => { const q = window.one.game.marks['red-door/roof-door'] ?? null; return q && { at: [q.at.x, q.at.y, q.at.z], facing: q.facing }; }); if (!w.check('there is a stair door', m)) return;
    await w.put(m.at, m.facing, 1000); await w.p.evaluate(watch); await w.key('KeyE'); await w.wait(3500); await holds(w, 'up on the roof'); await w.key('KeyE'); await w.wait(3500); await holds(w, 'down on the street');
  }],
];
