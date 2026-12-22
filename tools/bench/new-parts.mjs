// Where the time goes on the new game's pages, at half speed (rows B9a and B9d). parts.mjs does the same for the old game.
//
//   pnpm next --port 47361
//   node tools/timing.mjs -- node tools/bench/new-parts.mjs page http://localhost:47361/walk/?on=slopes
//   node tools/timing.mjs -- node tools/bench/new-parts.mjs page "http://localhost:47361/kit/?room=climb&bot=well"
//   node tools/timing.mjs -- node tools/bench/new-parts.mjs fight "http://localhost:47361/yard/?play=dummy&bot=1" --foes 1,6,12,24
//
//   page    a page made with src/page/engine.ts: he runs ahead for 8 seconds, or the page's own bot plays
//   fight   one tick of a fight, with more and more foes awake, a bot fighting them and nobody able to die
//   --slow 2   how many times slower
//
// The page's clock has steps of 0.1 ms, so a small part's middle can read 0. Its mean is given too, and that is right.
import { shared, wait, withPage } from './chrome.mjs';

const [what, address] = process.argv.slice(2), arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
if (!['page', 'fight'].includes(what) || !/^https?:/.test(address ?? '')) throw new Error('usage: node tools/bench/new-parts.mjs page|fight <address> [--slow 2] [--foes 1,6,12,24]');
const slow = Number(arg('slow', 2));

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
  const p = window.__page ?? window.kit.page, h = p.body.hero;
  wrap(p, 'frame', 'the frame'); wrap(p.drawing, 'draw', '  drawing'); wrap(p.hero, 'tick', '  he moves'); wrap(p.phys, 'step', '  physics'); wrap(p.cam, 'update', '  camera'); wrap(p.body, 'draw', '  his body');
  wrap(h.anim, 'update', '    pose'); wrap(h.sim, 'update', '    cloth');
  for (const [list, name] of [[p.ticks, '  the page, a tick'], [p.frames, '  the page, a frame']]) list.forEach((f, i) => { const o = { f }; wrap(o, 'f', `${name}${i ? ` ${i + 1}` : ''}`); list[i] = (...a) => o.f(...a); });
  // (the loop asks for `frame` by name each time, so it finds the one put here)
}
const read = `(() => Object.fromEntries(Object.entries(window.__times).filter(([, l]) => l.length).map(([n, l]) => { const s = [...l].sort((a, b) => a - b), at = (k) => s[Math.floor((s.length - 1) * k)]; return [n, [l.length, l.reduce((a, b) => a + b, 0) / l.length, at(.5), at(.95), at(1)]]; })))()`;
const show = (times) => { for (const [n, v] of Object.entries(times)) console.log(`  ${n.padEnd(24)}${String(v[0]).padStart(6)}${v.slice(1).map((x) => x.toFixed(2).padStart(9)).join('')}`); };

console.log(`${what}, slowed ${slow} times. ${shared()}`);
console.log(`  ${'ms'.padEnd(24)}${['times', 'mean', 'middle', '1 in 20', 'worst'].map((t, i) => t.padStart(i ? 9 : 6)).join('')}`);
const ready = what === 'fight' ? '!!window.yard?.fight' : '!!(window.__page ?? window.kit?.page) && document.getElementById("wait")?.hidden';
await withPage(address, ready, async (page) => {
  await wait(2500); await page.ask(`(${watch})(${JSON.stringify(what)})`); await page.slow(slow);
  const clear = 'for (const l of Object.values(window.__times)) l.length = 0';
  if (what === 'page') { await page.hold('KeyW', 'w', 87); await wait(1500); await page.ask(clear); await wait(8000); show(await page.ask(read)); }
  else for (const n of arg('foes', '1,6,12,24').split(',').map(Number)) { const got = await page.ask(`window.__foes(${n})`); await wait(2000); await page.ask(clear); await wait(6000); console.log(`  ${got} foes`); show(await page.ask(read)); }
  const missing = await page.ask('window.__missing'); if (missing.length) { console.error(`  not found, so not timed: ${missing.join(', ')}`); process.exitCode = 1; }
});
