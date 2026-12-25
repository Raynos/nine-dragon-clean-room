// Mission 5, home from the cable tunnel by umbrella, once by nothing but the arrow: he leaps out of the hole, opens the umbrella and turns to wherever the arrow stands. In the air it pointed
// the way on foot, over the next roof: whoever trusted it came down there and was put back into the hole, again and again, and the chain's own hands never said so, for they know the goal
// (25 December 2026). Gives back how it ended; whoever is back in the hole goes on with his usual hands.
const RUN = 0.25, LOOKS = 0.6, TURNS = 140;
const is = (w) => w.p.evaluate(() => { const o = window.one, h = o?.game?.hero; return h?.pos ? { x: h.pos.x, y: h.pos.y, z: h.pos.z, st: h.st, grounded: !!h.grounded, beat: o.visit.file.mine.live.get('beat')?.at.m5 ?? null, arrow: ((a) => (a ? [a.x, a.y, a.z].map((v) => Math.round(v)).join(' ') : 'none'))(o.mmo.roads?.[0]?.at) } : null; }).catch(() => null);

export async function homeByTheArrow(w) {
  const from = Date.now(), first = await is(w), way = []; if (!first) return { home: false, says: 'no page' }; const secs = () => (Date.now() - from) / 1000;
  // (the lens turns as a hand turns it, so many degrees a second, and only to the arrow)
  await w.p.evaluate(([H, T]) => {
    const o = window.one, k = o.game.cam, t0 = performance.now(), id = (window.hisFlight = {}); let was = t0; k.yaw = o.game.hero.facing + Math.PI;
    const turn = () => { if (window.hisFlight !== id) return; requestAnimationFrame(turn); const now = performance.now(), dt = (now - was) / 1000, h = o.game.hero.pos, a = o.mmo.roads?.[0]?.at; was = now; if (!a || (now - t0) / 1000 < H) return;
      const dx = a.x - h.x, dz = a.z - h.z; if (Math.hypot(dx, dz) < 1) return; const off = Math.atan2(dx, dz) + Math.PI - k.yaw, e = Math.atan2(Math.sin(off), Math.cos(off)); k.yaw += Math.sign(e) * Math.min(Math.abs(e), ((T * Math.PI) / 180) * dt); };
    turn();
  }, [RUN + LOOKS, TURNS]);
  await w.p.keyboard.down('KeyW'); await w.wait(RUN * 1000); await w.p.keyboard.down('Space'); let flew = false, end = 'not home within 40 s', home = false;
  while (secs() < 40) {
    await w.wait(400); const q = await is(w); if (!q) continue; if (q.st === 'glide') flew = true; way.push(`${secs().toFixed(0)} s ${q.x.toFixed(0)} ${q.y.toFixed(0)} ${q.z.toFixed(0)} ${q.st}, arrow ${q.arrow}`);
    if (q.beat !== first.beat) { home = true; end = `home after ${secs().toFixed(0)} s`; break; } if (flew && q.grounded && q.y > first.y - 3) { end = `put back into the hole after ${secs().toFixed(0)} s`; break; }
  }
  await w.p.keyboard.up('Space'); await w.p.keyboard.up('KeyW'); await w.p.evaluate(() => { window.hisFlight = null; }).catch(() => {});
  return { home, says: `${end}: ${way.filter((x, i) => i % 5 === 0 || i === way.length - 1).join(' | ')}` };
}
