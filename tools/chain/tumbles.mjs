// What counts as a fall of his, picture by picture: he goes down 5 m or more in one piece and at 8 m/s or faster, on no umbrella, no ladder and no line. A lift is too slow for it,
// a scene that sets him down elsewhere too fast, and whoever opens the umbrella on the way down has caught himself: that is said, and not counted. Nor is what a scene does to him, while his hands are off. Whoever is caught by the game in the middle of a fall and set down
// somewhere has. The page counts it in every picture and by its own time, for the player himself looks only twice a second (24 December 2026).
//   const falls = tumbles(FALL);  falls({ t, x, y, z, st, on, off })  once a picture (t in s, on: he has ground under him, off: his hands are off): null, or once it is over { m, from, how }, `how` being fell, caught or scene
export const FALL = { deep: 5, fast: 8, /** m/s: nobody falls so fast. He was set down there */ cut: 45, /** m: the same, sideways in one picture */ far: 4, /** s in the air without going down: the game holds its breath at a blow, and he falls on */ held: 0.3, /** he goes down on something */ own: ['glide', 'climb', 'ladder', 'zip', 'vault', 'dive', 'hang', 'mantle', 'sit'], /** and with these he has caught himself. (A ledge he strikes after 36 m is none: so he fell off the roof of mission 1, and died) */ saves: ['glide', 'zip', 'dive'] };
/** (it goes into the page as text: it uses nothing from out here) */
export function tumbles(F) {
  let was = null, from = null, deep = 0, most = 0, still = 0;
  const over = (how) => { const fell = deep >= F.deep && most >= F.fast ? { m: deep, from, how: from.off ? 'scene' : how } : null; deep = most = still = 0; return fell; };
  return (q) => {
    const p = was; was = q; if (!p || q.t <= p.t) return null; const dt = q.t - p.t, down = p.y - q.y, v = down / dt;
    if (F.own.includes(q.st)) return over(F.saves.includes(q.st) ? 'caught' : 'fell');
    if (Math.abs(v) > F.cut || Math.hypot(q.x - p.x, q.z - p.z) > F.far) return over('fell');
    if (down > 0.02) { if (!deep) from = p; deep += down; most = Math.max(most, v); still = 0; return null; }
    still += dt; return down < -0.02 || q.on || still >= F.held ? over('fell') : null;
  };
}
/** (in the page) looks from now on, in every picture: window.hisFalls, each { how, says } */
export const counts = `(() => { if (window.hisFalls) return; window.hisFalls = []; const falls = (${tumbles})(${JSON.stringify(FALL)}), at = (p) => [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(' ');
  const looks = (now) => { requestAnimationFrame(looks); const h = window.one?.game?.hero; if (!h?.pos) return; const { x, y, z } = h.pos, f = falls({ t: now / 1000, x, y, z, st: h.st, on: !!h.grounded, off: window.one.playing?.hands === 'none' }); if (f) window.hisFalls.push({ how: f.how, says: f.m.toFixed(0) + ' m, from ' + at(f.from) + ' to ' + at({ x, y, z }) }); };
  requestAnimationFrame(looks); })()`;
