// What counts as a fall of his, picture by picture: he goes down 5 m or more in one piece and at 8 m/s or faster, on no umbrella, no ladder and no line. A lift is too slow for it,
// a scene that sets him down elsewhere too fast, and whoever opens the umbrella on the way down hasn't fallen. Whoever is caught by the game in the middle of a fall and set down
// somewhere has. The page counts it in every picture and by its own time, for the player himself looks only twice a second (24 December 2026).
//   const falls = tumbles(FALL);  falls({ t, x, y, z, st, on })  once a picture (t in s, on: he has ground under him): how far he has fallen in m, once it is over, or 0
export const FALL = { deep: 5, fast: 8, /** m/s: nobody falls so fast. He was set down there */ cut: 45, /** m: the same, sideways in one picture */ far: 4, /** s in the air without going down: the game holds its breath at a blow, and he falls on */ held: 0.3, /** he does it himself */ own: ['glide', 'climb', 'ladder', 'zip', 'vault', 'dive', 'hang', 'mantle', 'sit'] };
/** (it goes into the page as text: it uses nothing from out here) */
export function tumbles(F) {
  let was = null, deep = 0, most = 0, still = 0;
  const over = () => { const fell = deep >= F.deep && most >= F.fast ? deep : 0; deep = most = still = 0; return fell; };
  return (q) => {
    const p = was; was = q; if (!p || q.t <= p.t) return 0; const dt = q.t - p.t, down = p.y - q.y, v = down / dt;
    if (F.own.includes(q.st)) { deep = most = still = 0; return 0; }
    if (Math.abs(v) > F.cut || Math.hypot(q.x - p.x, q.z - p.z) > F.far) return over();
    if (down > 0.02) { deep += down; most = Math.max(most, v); still = 0; return 0; }
    still += dt; return down < -0.02 || q.on || still >= F.held ? over() : 0;
  };
}
/** (in the page) counts from now on, in every picture: window.hisFalls */
export const counts = `(() => { if (window.hisFalls) return; window.hisFalls = []; const falls = (${tumbles})(${JSON.stringify(FALL)}); let from = null, high = null;
  const looks = (now) => { requestAnimationFrame(looks); const h = window.one?.game?.hero; if (!h?.pos) return; const { x, y, z } = h.pos, at = [x, y, z].map((v) => v.toFixed(1)).join(' '), m = falls({ t: now / 1000, x, y, z, st: h.st, on: !!h.grounded }); /* (not the picture he lands in) */ if (h.grounded && !m && (high === null || Math.abs(y - high) < 0.1)) from = at; high = y; if (m) { window.hisFalls.push(m.toFixed(0) + ' m, from ' + (from ?? '?') + ' to ' + at); from = at; } };
  requestAnimationFrame(looks); })()`;
