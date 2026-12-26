// What a walk's log can't say afterwards: the last 10 s before a fall, a hang or a fight without an end. Runs in the page of every walk (tools/walk.mjs), keeps four looks a second in memory, and
// speaks only then, on the page's console, in a line that begins with SAYS: where he was, how fast, which keys or how far the stick, where the lens looks, where the arrow lies and for which quest,
// how near the next wall is, and who is after him. (He fell 11 m beside Drowned Market's stair and stood 200 s at a stone in mission 17, and nobody could say what his hands did. 25 December 2026)
export const SAYS = 'THE LAST 10 S';
/** (in the page: nothing from outside but `says` and `most`) */
export const lately = ({ says, most }) => {
  const EACH = 0.25, KEEPS = 10, FALLS = 6, HANGS = 20, FIGHTS = 90, NEAR = 1, /* (stuck, he goes back a few steps and tries again: 57 s in Sparrow Town on 25 December 2026, and never 20 s within 1 m) */ TRIES = 40, ROUND = 5, down = new Set(), looks = []; let t = 0, last = performance.now(), next = 0, off = null, spot = null, stood = 0, hung = false, about = null, tried = 0, lost = false, fought = 0, told = false, n = 0;
  for (const [kind, on] of [['keydown', true], ['keyup', false]]) addEventListener(kind, (e) => { if (on) down.add(e.code); else down.delete(e.code); }, true);
  const r = (v) => Math.round(v * 10) / 10, deg = (a) => Math.round((Math.atan2(Math.sin(a), Math.cos(a)) * 180) / Math.PI), at = (p) => `${r(p.x)} ${r(p.y)} ${r(p.z)}`;
  const speaks = (why) => { if (n++ >= most) return; console.info(`${says}: ${why}: ${looks.map((l) => l.says).join(' | ')}`); };
  /** m to the nearest solid thing at his chest, and where it lies: ahead of him 0, on his left 90 */
  const wall = (g, h) => { const phys = g.fight?.phys; if (!phys?.cast) return ''; let least = 3, way = 0; for (let i = 0; i < 8; i++) { const a = g.cam.yaw + (i * Math.PI) / 4, hit = phys.cast(h.x, h.y + 0.9, h.z, -Math.sin(a), 0, -Math.cos(a), least); if (hit && hit.t < least) { least = hit.t; way = i * 45; } } return least < 3 ? `, wall ${least.toFixed(2)} m at ${way}` : ''; };
  const look = () => {
    requestAnimationFrame(look); const now = performance.now(), dt = Math.min(0.25, Math.max(0, (now - last) / 1000)); last = now; const one = window.one, g = one?.game, hero = g?.hero; if (!hero?.pos) { looks.length = 0; off = spot = null; return; } t += dt;
    const h = hero.pos, f = g.fight, p = one.playing, busy = !!(one.veiled || one.words?.talking || p?.black || p?.hands === 'none' || document.querySelector('.asks .talk-reply, .mmo-pane')), rides = (g.rides?.rides ?? []).some((x) => x.aboard !== null);
    if (t >= next) {
      next = t + EACH; const m = g.input?.move, v = hero.vel ?? { x: 0, y: 0, z: 0 }, keys = [...down].map((k) => k.replace(/^Key/, '')).join('+'), after = (f?.foes ?? []).filter((x) => x.alive && x.awake && !x.yielded && !x.gone).map((x) => ({ x, d: Math.hypot(x.pos.x - h.x, x.pos.z - h.z) })).sort((a, b) => a.d - b.d);
      const roads = (one.mmo?.roads ?? []).slice(0, 2).map((q) => `${at(q.at)} for ${at(q.goal)}${q.name ? ` by ${q.name}` : ''}, ${Math.round(q.long)} m`).join(' and ');
      looks.push({ t, says: `${at(h)} ${hero.st} ${Math.hypot(v.x, v.z).toFixed(1)} m/s${Math.abs(v.y) > 0.5 ? `, up ${r(v.y)}` : ''}, ${keys || 'no key'}${m && (m.x || m.y) ? `, stick ${r(m.x)} ${r(m.y)}` : ''}, lens ${deg(g.cam?.yaw ?? 0)}, arrow ${roads || 'none'}${wall(g, h)}${after.length ? `, after him ${after.slice(0, 3).map(({ x, d }) => `${x.name ?? x.kind} ${x.st} ${r(d)} m, ${r(x.pos.y - h.y)} up`).join('; ')}${after.length > 3 ? ` and ${after.length - 3} more` : ''}` : ''}` }); while (looks[0].t < t - KEEPS) looks.shift();
    }
    // a fall: so far under where he left the ground, and nothing carries him
    if (hero.grounded || rides || busy || hero.st === 'glide' || hero.hook || hero.st === 'hang' || hero.st === 'climb') off = null; else { off ??= { y: h.y, told: false }; off.y = Math.max(off.y, h.y); if (!off.told && off.y - h.y > FALLS) { off.told = true; speaks(`a fall, ${r(off.y - h.y)} m down so far`); } }
    const near = spot && Math.hypot(spot.x - h.x, spot.y - h.y, spot.z - h.z) < NEAR; if (!near || busy || rides) { spot = { x: h.x, y: h.y, z: h.z }; stood = 0; hung = false; } else stood += dt;
    if (!about || busy || rides || f?.fighting || Math.hypot(about.x - h.x, about.y - h.y, about.z - h.z) > ROUND) { about = { x: h.x, y: h.y, z: h.z }; tried = 0; lost = false; } else tried += dt;
    if (f?.fighting && !busy) { fought += dt; stood = 0; if (fought > FIGHTS && !told) { told = true; speaks(`a fight of ${FIGHTS} s without an end`); } } else if (!f?.fighting) { fought = 0; told = false; }
    if (stood > HANGS && !hung) { hung = lost = true; speaks(`he stands within ${NEAR} m for ${HANGS} s`); }
    if (tried > TRIES && !lost) { lost = true; speaks(`he gets no more than ${ROUND} m away for ${TRIES} s`); }
  }; look();
};
