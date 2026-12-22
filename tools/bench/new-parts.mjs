// Where the time goes on the new game's pages, at half speed (rows B9a and B9d). parts.mjs does the same for the old game.
//
//   pnpm next --port 47361
//   node tools/timing.mjs -- node tools/bench/new-parts.mjs page http://localhost:47361/walk/?on=slopes
//   node tools/timing.mjs -- node tools/bench/new-parts.mjs page "http://localhost:47361/kit/?room=climb&bot=well"
//   node tools/timing.mjs -- node tools/bench/new-parts.mjs fight "http://localhost:47361/yard/?play=dummy&bot=1" --foes 1,6,12,24
//
//   page    a page made with src/page/engine.ts: he runs ahead for 8 seconds, or the page's own bot plays
//   fight   one tick of a fight, with more and more foes awake, a bot fighting them and nobody able to die
//   --slow 1,2   how many times slower, one after the other on the same page (2)   --secs 8   how long each is watched
//
// The page's clock has steps of 0.1 ms, so a small part's middle can read 0. Its mean is given too, and that is right.
import { shared, wait, withPage } from './chrome.mjs';

/** In the page. Keeps, for each name, how long it took in each frame or tick. What runs inside another is counted in both. */
function watch(kind) {
  const T = window.__times = {}, missing = window.__missing = [];
  const wrap = (o, k, name) => { const f = o?.[k]; if (typeof f !== 'function') { missing.push(name); return; } T[name] = []; o[k] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { T[name].push(performance.now() - t); } }; };
  if (kind === 'fight') {
    const { fight: f, hero } = window.yard, alive = () => { for (const e of f.foes) e.hp = e.maxHp = 1e9; f.fighter.hp = f.fighter.maxHp = 1e9; };
    wrap(f, 'tick', 'a tick'); wrap(hero.place.phys, 'step', '  physics'); setInterval(alive, 200);
    window.__foes = (n) => { while (f.foes.length < n) { const a = f.foes.length * 0.7, r = 5 + (f.foes.length % 3) * 2.5; f.spawn('cleaver_boy', 6, { x: Math.sin(a) * r, y: hero.pos.y, z: Math.cos(a) * r }).wake?.(); } alive(); return f.foes.length; };
    return;
  }
  const p = window.__page ?? window.kit.page, h = p.body.hero, home = { ...p.hero.pos }, facing = p.hero.facing;
  // (back to where he began, so that each speed is timed over the same ground; a page with a bot is left alone)
  window.__home = () => { if (window.__page) p.go(home, facing); };
  wrap(p, 'frame', 'the frame'); wrap(p.drawing, 'draw', '  drawing'); wrap(p.hero, 'tick', '  he moves'); wrap(p.phys, 'step', '  physics'); wrap(p.cam, 'update', '  camera'); wrap(p.body, 'draw', '  his body');
  wrap(p, 'tick', '  a tick, all'); wrap(p.stream, 'tick', '    cells'); if (p.rooms) wrap(p.rooms, 'tick', '    rooms'); if (p.nav) wrap(p.nav, 'work', '    routes'); if (p.drawing.again) wrap(p.drawing, 'again', '    a cell drawn again');
  wrap(h.anim, 'update', '    pose'); wrap(h.sim, 'update', '    cloth');
  for (const [list, name] of [[p.ticks, '  the page, a tick'], [p.frames, '  the page, a frame']]) list.forEach((f, i) => { const o = { f }; wrap(o, 'f', `${name}${i ? ` ${i + 1}` : ''}`); list[i] = (...a) => o.f(...a); });
  // (the loop asks for `frame` by name each time, so it finds the one put here)
}
const read = `(() => Object.fromEntries(Object.entries(window.__times).filter(([, l]) => l.length).map(([n, l]) => { const s = [...l].sort((a, b) => a - b), at = (k) => s[Math.floor((s.length - 1) * k)]; return [n, [l.length, l.reduce((a, b) => a + b, 0) / l.length, at(.5), at(.95), at(1)]]; })))()`;
const clear = 'for (const l of Object.values(window.__times)) l.length = 0';
export const head = () => `  ${'ms'.padEnd(24)}${['times', 'mean', 'middle', '1 in 20', 'worst'].map((t, i) => t.padStart(i ? 9 : 6)).join('')}`;
export const lines = (times) => Object.entries(times).map(([n, v]) => `  ${n.padEnd(24)}${String(v[0]).padStart(6)}${v.slice(1).map((x) => x.toFixed(2).padStart(9)).join('')}`).join('\n');

/** Opens the page once and times it at each of `rates`. Gives `{ rate, foes, times, picture }` for each, times being [how often, mean, middle, 1 in 20, worst]. */
export async function measure(kind, address, { rates = [2], secs = 8, foes = [1, 6, 12, 24] } = {}) {
  const ready = kind === 'fight' ? '!!window.yard?.fight' : '!!(window.__page ?? window.kit?.page) && document.getElementById("wait")?.hidden';
  return withPage(address, ready, async (page) => {
    await wait(2500); await page.ask(`(${watch})(${JSON.stringify(kind)})`);
    const missing = await page.ask('window.__missing'), done = [];
    if (missing.length) throw new Error(`not found on the page, so it cannot be timed: ${missing.join(', ')}`);
    if (kind === 'page') await page.hold('KeyW', 'w', 87);
    for (const n of kind === 'page' ? [0] : foes) for (const rate of rates) {
      await page.slow(rate);
      const got = kind === 'page' ? await page.ask('window.__home()') : await page.ask(`window.__foes(${n})`);
      await wait(1500); await page.ask(clear); if (kind === 'page') await page.ask('(window.__page ?? window.kit.page).parts.reset()');
      await wait(secs * 1000);
      const picture = kind === 'page' ? await page.ask('(({ draws, triangles, fps }) => `${draws} draws, ${Math.round(triangles / 1000)} thousand triangles, ${fps} frames a second`)((window.__page ?? window.kit.page).parts.read())') : '';
      done.push({ rate, foes: got, times: await page.ask(read), picture });
    }
    return done;
  });
}

if (process.argv[1] === import.meta.filename) {
  const [what, address] = process.argv.slice(2), arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; }, list = (k, d) => String(arg(k, d)).split(',').map(Number);
  if (!['page', 'fight'].includes(what) || !/^https?:/.test(address ?? '')) throw new Error('usage: node tools/bench/new-parts.mjs page|fight <address> [--slow 1,2] [--secs 8] [--foes 1,6,12,24]');
  console.log(`${what}. ${shared()}\n${head()}`);
  for (const r of await measure(what, address, { rates: list('slow', 2), secs: Number(arg('secs', 8)), foes: list('foes', '1,6,12,24') })) console.log(`${r.rate === 1 ? 'full speed' : `slowed ${r.rate} times`}${r.foes ? `, ${r.foes} foes` : ''}\n${lines(r.times)}${r.picture && `\n  ${r.picture}`}`);
}
