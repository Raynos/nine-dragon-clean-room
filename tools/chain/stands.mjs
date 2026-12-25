// Where he stands on one spot for long, with his hands free and nobody after him: in the middle of a mission that is what a player calls stuck, and a mission that ends whole still had it.
// In the strict run of 24 December 2026 he stood in Riverside for 87 s, and what other missions had of that kind nobody could say. The page counts it itself, picture by picture, as it does his falls (tumbles.mjs).
//   const stands = still(STAND);  stands({ t, x, y, z, busy })  once a picture (t in s; busy: a talk, a film, a fight, a load): null, or once he goes on { secs, x, y, z }
export const STAND = { /** m: within it he is on the same spot */ wide: 1, /** s, free: from then on it counts */ long: 20 };

/** (it goes into the page as text: it uses nothing from out here) */
export function still(S) {
  let at = null, was = 0, secs = 0;
  return (q) => {
    const dt = Math.min(0.25, Math.max(0, q.t - was)); was = q.t; if (at && Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z) <= S.wide) { if (!q.busy) secs += dt; return null; }
    const over = at && secs >= S.long ? { secs, ...at } : null; at = { x: q.x, y: q.y, z: q.z }; secs = 0; return over;
  };
}
/** (in the page) looks from now on, in every picture: window.hisStands, each in words, once he has gone on from there. Who never does is said by the walk itself */
export const watches = `(() => { if (window.hisStands) return; window.hisStands = []; const stands = (${still})(${JSON.stringify(STAND)});
  const looks = (now) => { requestAnimationFrame(looks); const o = window.one, g = o?.game, h = g?.hero; if (!h?.pos) return; const { x, y, z } = h.pos, foe = (g.fight?.foes ?? []).some((f) => f.alive && f.awake && !f.yielded && !f.gone && Math.hypot(f.pos.x - x, f.pos.y - y, f.pos.z - z) < 25);
    const s = stands({ t: now / 1000, x, y, z, busy: !!foe || !!o.veiled || !!o.words?.talking || o.playing?.hands === 'none' }); if (s) window.hisStands.push(s.secs.toFixed(0) + ' s at ' + [s.x, s.y, s.z].map((v) => v.toFixed(1)).join(' ')); };
  requestAnimationFrame(looks); })()`;
