// What a picture of the open city costs, at fixed spots and on one fixed flight: the processor's part, the graphics chip's part pass by
// pass, draws, triangles, and what he would really see (pictures a second, the slowest hundredth).
//
//   node tools/bench/speed.mjs http://localhost:47353/one/            every spot and the flight
//   --only square,market    those alone, in that order (`flight` too) --size 1440x810 --ratio 1     how big the picture is
//   --each shadow,ao        every spot once more without each of those, each between two runs with it: shadow, ao, bloom, traa, eye,
//                           people, near, far, districts, half (half the pixels each way), sight (people out of the picture are drawn too)
//                           Any other word is a function of the page's own: `--each folk` calls window.folk(true), which leaves something out and
//                           says how many, and window.folk(false) to bring it back
//   --js <file>             a script for the page, run before anything is measured (the functions for --each, say)
//   --tell <name>           after each spot what the page has written down under window.<name>, a list that begins anew each time
//   --at name:x,y,z,turn,tilt;name:...   spots of one's own (degrees; tilt may be left out), after those of --only, or alone
//   --profile               which functions the processor's time goes to      --shots <folder>       a picture of every spot
//   --json <file>           all of it, to compare two runs                    --secs 6               how long each spot is played
//   --who                   whose the draws of one picture are, pass by pass
//   --capped                with Chrome's usual limit of 60 pictures a second
//
// The numbers of a spot: `own` is this thread's time in one picture. `chip` is from the first pass's beginning to the last one's end (the
// passes overlap on this chip, so their own times don't add up: what one costs is told by --each). `both` is one picture handed over and
// waited for. `many` is thirty handed over at once and waited for, by thirty: what the slower of the two allows. `fps`, `low 1%` (ms) and
// `worst` (ms) are the page left alone, with no limit of 60. While others work on this Mac all of them are too high: compare only runs
// taken back to back.
//
// three draws a scene once for each number of its own clock, and that goes on only with requestAnimationFrame. Pictures asked for by hand
// have to move it on (`draws`), or all but the first are one empty square: the first version of this bench measured that.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadavg } from 'node:os';
import { join } from 'node:path';
import { shared, withPage } from './chrome.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; }, has = (k) => process.argv.includes(`--${k}`);
const url = process.argv[2]; if (!/^https?:/.test(url ?? '')) throw new Error('usage: node tools/bench/speed.mjs <address of /one/> [--only square] [--each ao] [--profile] [--json file]');
/** where, and which way he looks: a spot's name of src/zone/city/marks.ts, or a place in the air. `turn` and `tilt` in degrees */
const SPOTS = {
  square: { mark: 'dragon-gate/start', turn: 0, tilt: -4 },
  market: { mark: 'night-market/rise', turn: 0, tilt: -4 },
  temple: { mark: 'temple-street/rise', turn: 0, tilt: -4 },
  riverside: { at: { x: -58, y: 13.1, z: 29 }, turn: 0, tilt: -2 },
  stair: { mark: 'stair-to-red-door/rise', turn: 0, tilt: 5 },
  high: { at: { x: 0, y: 330, z: 235 }, turn: 180, tilt: -14, flies: true },
  empty: { at: { x: 0, y: 330, z: 235 }, turn: 0, tilt: -14, flies: true },
};
/** the flight: from the square up and across the cube, over the west side and down to the river. 16 m/s, about 50 s */
const WAY = [[-2.6, 256, 100], [-2.6, 290, 60], [90, 285, -40], [150, 262, -120], [40, 300, -190], [-120, 270, -150], [-190, 210, -40], [-150, 120, 60], [-90, 60, 40], [-58, 20, 29]];
for (const own of arg('at')?.split(';') ?? []) { const [name, at] = own.split(':'), [x, y, z, turn = 0, tilt = -4] = at.split(',').map(Number); SPOTS[name] = { at: { x, y, z }, turn, tilt }; }
const [w, h] = arg('size', '1440x810').split('x').map(Number), mine = arg('at')?.split(';').map((s) => s.split(':')[0]) ?? [], only = arg('only') || mine.length ? [...arg('only')?.split(',') ?? [], ...mine] : null, each = arg('each')?.split(',') ?? [], secs = Number(arg('secs', 6));

/** runs in the page */
function rig() {
  const { screen } = window.one, R = screen.renderer, B = R.backend, city = () => window.__city, S = window.__speed = { from: performance.now() }, game = () => window.one.game;
  const real = R.setAnimationLoop.bind(R), rest = (ms = 0) => new Promise((r) => setTimeout(r, ms)), names = new Map();
  const begins = B.beginRender; B.beginRender = function (c) { const t = c.textures?.[0], d = c.depthTexture; names.set(String(B.getTimestampUID(c)), `${t?.name || (d ? d.name || 'depth' : 'screen')} ${c.width}x${c.height}`); return begins.call(this, c); };
  const q = (l, k) => { const s = [...l].sort((a, b) => a - b); return +(s[Math.min(s.length - 1, Math.floor(s.length * k))] ?? 0).toFixed(2); }, spread = (l) => ({ mid: q(l, .5), busy: q(l, .95), worst: q(l, 1) });
  const draws = (dt) => { R._animation.nodes.nodeFrame.update(); window.one.frame(dt); }, done = () => B.device.queue.onSubmittedWorkDone();
  S.stops = () => { real(null); };
  S.hands = () => { window.one.input.blocked = true; };
  S.place = ({ mark, at, turn = 0, tilt = 0, flies }) => {
    const g = game(), m = mark ? g.marks[mark] : { at, facing: 0 }; if (!m) return `no ${mark}: ${Object.keys(g.marks).slice(0, 400).join(' ')}`;
    g.hero.fly(false); g.put({ at: { ...m.at }, facing: m.facing }); if (flies) g.hero.fly(true); S.look = () => { g.cam.yaw = m.facing + Math.PI + turn * Math.PI / 180; g.cam.pitch = tilt * Math.PI / 180; }; S.at = { ...g.hero.pos }; S.flies = !!flies; S.look(); return '';
  };
  const holds = () => { const g = game(); if (S.flies) { Object.assign(g.hero.pos, S.at); g.hero.vel.x = g.hero.vel.y = g.hero.vel.z = 0; } S.look?.(); g.fight.fighter.hp = g.fight.fighter.maxHp; };
  S.calm = async () => {
    const d = city().dress, f = city().ground.far, t = performance.now(), at = { ...S.at }; await city().ground.round(at); await d.round(at); let still = 0, asked = -1;
    /* (in his first 9 to 13 s a laptop's sharpest pictures come in: src/core/moves.ts) */ while ((still < 150 || performance.now() - S.from < 14000) && performance.now() - t < 90000) { holds(); draws(1 / 60); await rest(1); const wait = d.busy || d.orders || [...d.all.values()].some((x) => x === 'comes' || x.entering) || f.counts.missing || screen.shaders.here < screen.shaders.asked || screen.shaders.asked !== asked || !d.air.light.still; asked = screen.shaders.asked; still = wait ? 0 : still + 1; }
    return Math.round(performance.now() - t);
  };
  S.still = async (n) => {
    const own = [], both = [], calls = [], tris = [], chip = [], passes = new Map(); let raw = null; const pool = B.timestampQueryPool?.render;
    if (pool && !pool.spied) { pool.spied = true; const get = pool.resultBuffer.getMappedRange.bind(pool.resultBuffer); pool.resultBuffer.getMappedRange = (...a) => { const b = get(...a); pool.raw = new BigUint64Array(b.slice(0)); return b; }; }
    if (pool) await R.resolveTimestampsAsync('render');
    for (let i = 0; i < n; i++) {
      holds(); names.clear(); const t = performance.now(); draws(1 / 60); own.push(performance.now() - t); calls.push(R.info.render.drawCalls); tris.push(R.info.render.triangles); await done(); both.push(performance.now() - t);
      if (pool) { const at = new Map(pool.queryOffsets); pool.raw = null; await R.resolveTimestampsAsync('render'); raw = pool.raw; if (raw) { let a = null, z = null; for (const [id, k] of at) { const s = raw[k], e = raw[k + 1]; if (e <= s) continue; if (a === null || s < a) a = s; if (z === null || e > z) z = e; const name = names.get(id) ?? id; if (!passes.has(name)) passes.set(name, []); passes.get(name).push(Number(e - s) / 1e6); } if (a !== null) chip.push(Number(z - a) / 1e6); } }
    }
    const many = []; for (let k = 0; k < 4; k++) { const t = performance.now(); for (let i = 0; i < 30; i++) { holds(); draws(1 / 60); } await done(); many.push((performance.now() - t) / 30); if (pool) await R.resolveTimestampsAsync('render'); await rest(20); }
    return { own: spread(own), both: spread(both), chip: spread(chip), many: q(many, .5), draws: q(calls, .5), triangles: q(tris, .5), passes: Object.fromEntries([...passes].map(([k, l]) => [k, { times: +(l.length / n).toFixed(1), ms: +(l.reduce((a, b) => a + b, 0) / n).toFixed(2) }])) };
  };
  /** leaves one thing out (gives how many were found), until `puts` */
  const undo = [];
  S.puts = () => { for (const f of undo.splice(0).reverse()) f(); };
  S.cut = (name) => {
    const { day, dress, ground } = city(), { scene } = game(), sets = (o, k, v) => { const own = Object.getOwnPropertyDescriptor(o, k); Object.defineProperty(o, k, { configurable: true, get: () => v, set() {} }); undo.push(() => { if (own) Object.defineProperty(o, k, own); else delete o[k]; }); };
    const pass = { ao: 'GTAONode', bloom: 'BloomNode', traa: 'TRAANode', eye: 'DarkEye' }[name];
    if (pass) { const met = new Set(), f = R._animation.nodes.nodeFrame, was = f.updateBeforeNode; f.updateBeforeNode = function (n) { if (n.constructor.type === pass) met.add(n); return was.call(this, n); }; draws(1 / 60); delete f.updateBeforeNode; for (const n of met) sets(n, 'updateBefore', () => undefined); return met.size; }
    if (name === 'shadow') { for (const s of [dress.air.hours.sun, day.sun]) { sets(s.shadow, 'needsUpdate', false); sets(s.shadow, 'autoUpdate', false); } return 2; }
    if (name === 'people') { let n = 0; for (const o of scene.children) { let any = false; o.traverse((x) => { any ||= !!x.isSkinnedMesh; }); if (any) { sets(o, 'visible', false); n++; } } return n; }
    if (name === 'sight') { let n = 0; scene.traverse((o) => { if (o.isMesh && o.frustumCulled && (o.isSkinnedMesh || o.name === 'cloth') && Object.hasOwn(o, 'boundingSphere')) { sets(o, 'frustumCulled', false); n++; } }); return n; }
    if (name === 'near') { sets(ground.drawing.shared.group, 'visible', false); return 1; }
    if (name === 'far') { sets(ground.drawing.farWhole.mesh, 'visible', false); return 1; }
    if (name === 'districts') { let n = 0; for (const x of dress.all.values()) if (x.group) { sets(x.group, 'visible', false); n++; } return n; }
    if (name === 'half') { const was = R.getPixelRatio(); R.setPixelRatio(was / 2); undo.push(() => R.setPixelRatio(was)); return 1; }
    if (typeof window[name] === 'function') { const n = window[name](true); undo.push(() => window[name](false)); return n; }
    return 0;
  };
  /** whose the draws of one picture are, and in which pass: [things, draws, triangles] */
  S.who = () => {
    const T = window.one.THREE, cam = game().camera, seen = new T.Frustum(), m = new T.Matrix4(), v = new T.Vector3(), eye = new T.Vector3(), people = {};
    const was = B.draw, all = new Map(), top = (o) => {
      let at = o, who = null; for (; at.parent && !at.parent.isScene; at = at.parent) if (at.parent.children.some((c) => c.isSkinnedMesh)) who = at.parent; if (!who && !at.isSkinnedMesh) return at.name || o.name || o.material?.name || o.type; who ??= at;
      cam.updateMatrixWorld(); seen.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem); v.setFromMatrixPosition(who.matrixWorld); v.y += .9; const far = v.distanceTo(eye.setFromMatrixPosition(cam.matrixWorld));
      const where = seen.intersectsSphere(new T.Sphere(v.clone(), 1.8)) ? `in the picture, ${far < 8 ? 'under 8 m' : far < 25 ? '8 to 25 m' : 'over 25 m'}` : 'OUT OF THE PICTURE'; const q = people[where] ??= { who: new Set(), parts: {} }; q.who.add(who.uuid); const part = o.name || o.material?.name || o.type; q.parts[part] = (q.parts[part] ?? 0) + 1; return `person ${where}`;
    };
    B.draw = function (x, info) { const a = R.info.render.drawCalls, b = R.info.render.triangles; was.call(this, x, info); const t = x.context.textures?.[0], k = `${t?.name || (x.context.depthTexture ? 'depth' : 'screen')} | ${top(x.object)}`, q = all.get(k) ?? [0, 0, 0]; q[0]++; q[1] += R.info.render.drawCalls - a; q[2] += R.info.render.triangles - b; all.set(k, q); };
    draws(1 / 60); delete B.draw; S.people = Object.entries(people).map(([k, q]) => `${k}: ${q.who.size} people, ${Object.entries(q.parts).sort((a, b) => b[1] - a[1]).map(([n, c]) => `${c} ${n}`).join(', ')}`); return Object.fromEntries([...all].sort((a, b) => b[1][1] - a[1][1]));
  };
  /** how long each part of a picture takes this thread, whatever it calls counted in */
  S.parts = async (n) => {
    const g = game(), { dress, ground } = city(), town = window.one.town, sums = {}, back = [];
    const times = (label, o, k) => { if (typeof o?.[k] !== 'function') return; const was = o[k], own = Object.hasOwn(o, k); sums[label] ??= 0; o[k] = function (...a) { const t = performance.now(); try { return was.apply(this, a); } finally { sums[label] += performance.now() - t; } }; back.push(() => { if (own) o[k] = was; else delete o[k]; }); };
    for (const [label, o, k] of [['game.tick', g, 'tick'], ['fight.tick', g.fight, 'tick'], ['physics', g.phys, 'step'], ['town.tick', town, 'tick'], ['game.draw', g, 'draw'], ['dress.draw', dress, 'draw'], ['render', ground.drawing, 'draw'], ['his body', g.body, 'draw'], ['sounds', g.sounds, 'update'], ['town.draw', town, 'draw']]) times(label, o, k);
    for (const e of [...g.extras]) for (const k of ['tick', 'draw']) times(`extras.${k}`, e, k);
    let all = 0; for (let i = 0; i < n; i++) { holds(); const t = performance.now(); draws(1 / 60); all += performance.now() - t; if (i % 10 === 9) { await done(); if (B.timestampQueryPool?.render) await R.resolveTimestampsAsync('render'); } } for (const f of back) f();
    return Object.fromEntries([['all', all], ...Object.entries(sums)].map(([k, v]) => [k, +(v / n).toFixed(2)]));
  };
  /** pictures as they come, `secs` long, or along `way` */
  S.plays = (secs, way) => new Promise((ok) => {
    const gaps = [], own = [], slow = []; let last = 0, from = 0, k = 0, along = 0, at = way ? [...way[0]] : null; const g = game(), speed = 16;
    if (way) { g.hero.fly(true); S.flies = true; }
    const step = (now) => {
      if (!from) from = now; const dt = last ? Math.min(.1, (now - last) / 1000) : 0; let over = now - from > secs * 1000;
      if (way) { along += speed * dt; for (;;) { const a = way[k], b = way[k + 1]; if (!b) { over = true; break; } const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (along > l) { along -= l; k++; continue; } const f = along / l; at = a.map((v, i) => v + (b[i] - v) * f); const yaw = Math.atan2(a[0] - b[0], a[2] - b[2]); S.look = () => { let d = yaw - g.cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); g.cam.yaw += d * Math.min(1, dt * 1.5); g.cam.pitch = -.2; }; break; } S.at = { x: at[0], y: at[1], z: at[2] }; }
      holds(); if (last) { gaps.push(now - last); if (now - last > 50) slow.push({ at: Object.values(S.at).map((v) => Math.round(v)), gap: Math.round(now - last), own: Math.round(own.at(-1) ?? 0), shaders: screen.shaders.asked }); } last = now;
      const t = performance.now(); window.one.frame(dt); own.push(performance.now() - t); if (gaps.length % 40 === 39 && B.timestampQueryPool?.render) void R.resolveTimestampsAsync('render');
      if (over) { real(null); const all = gaps.reduce((a, b) => a + b, 0), worst = [...gaps].sort((a, b) => b - a).slice(0, Math.max(1, Math.round(gaps.length / 100))); ok({ pictures: gaps.length, fps: +(1000 * gaps.length / all).toFixed(1), gap: spread(gaps), low: +(worst.reduce((a, b) => a + b, 0) / worst.length).toFixed(1), own: spread(own), slow }); }
    };
    real(step);
  });
  return { gpu: B.device?.adapterInfo?.architecture ?? '?', time: !!B.trackTimestamp, size: R.getDrawingBufferSize(new window.one.THREE.Vector2()).toArray() };
}

const to = new URL(url); for (const [k, v] of Object.entries({ city: 'city', mute: '1', time: '1', w, h, ratio: arg('ratio', '1') })) to.searchParams.set(k, v);
const out = { when: new Date().toISOString(), load: loadavg()[0], url, size: `${w}x${h}`, ratio: arg('ratio', '1'), spots: {} }, fit = (n, k = 8) => String(n).padStart(k), run = (code) => `__speed.${code}`;
await withPage(to.href, "document.documentElement.dataset.shown === 'yes' && !document.body.classList.contains('loading') && !!window.__city", async ({ ask, send }) => {
  const is = await ask(`(${rig})()`); console.log(`${is.gpu}, ${is.size.join(' x ')}, clock on the chip: ${is.time ? 'yes' : 'NO'}${has('capped') ? ', at most 60 a second' : ''}. ${shared()}`); out.is = is; if (arg('js')) await ask(`${readFileSync(arg('js'), 'utf8')};0`); await ask(run('stops()')); await ask(run('hands()'));
  console.log(`${'spot'.padEnd(10)}${['own', '1 in 20', 'chip', 'both', 'many', 'draws', 'triang.', 'fps', 'low 1%', 'worst'].map((x) => fit(x)).join('')}`);
  for (const name of only ?? [...Object.keys(SPOTS), 'flight']) try {
    if (name !== 'flight' && !SPOTS[name]) throw new Error('no such spot');
    const flight = name === 'flight', wrong = await ask(run(`place(${JSON.stringify(flight ? { at: { x: WAY[0][0], y: WAY[0][1], z: WAY[0][2] }, flies: true } : SPOTS[name])})`)); if (wrong) throw new Error(wrong);
    const ready = await ask(run('calm()')), s = flight ? null : await ask(run('still(60)')), parts = flight ? null : await ask(run('parts(60)')), who = flight ? null : await ask(run('who()'));
    if (has('profile')) { await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 200 }); await send('Profiler.start'); }
    const r = await ask(run(`plays(${flight ? 120 : secs}, ${flight ? JSON.stringify(WAY) : 'null'})`)), p = has('profile') ? (await send('Profiler.stop')).profile : null, spot = out.spots[name] = { ready, still: s, parts, who, plays: r };
    console.log(`${name.padEnd(10)}${[s?.own.mid ?? r.own.mid, s?.own.busy ?? r.own.busy, s?.chip.mid ?? '', s?.both.mid ?? '', s?.many ?? '', s?.draws ?? '', s ? `${(s.triangles / 1e6).toFixed(2)}M` : '', r.fps, r.low, r.gap.worst].map((x) => fit(x)).join('')}`);
    if (s) console.log(`  passes (they overlap): ${Object.entries(s.passes).sort((a, b) => b[1].ms - a[1].ms).map(([k, v]) => `${k}${v.times > 1 ? ` x${v.times}` : ''} ${v.ms}`).join(' | ')}`);
    if (parts) console.log(`  this thread: ${Object.entries(parts).map(([k, v]) => `${k} ${v}`).join(' | ')}`);
    if (who && has('who')) console.log((await ask('__speed.people')).map((x) => `    ${x}\n`).join('') + Object.entries(who).slice(0, 40).map(([k, [n, d, t]]) => `    ${fit(n, 4)} things ${fit(d, 4)} draws ${fit((t / 1000).toFixed(0), 6)}k  ${k}`).join('\n'));
    if (r.slow.length) console.log(`  over 50 ms: ${r.slow.length} pictures of ${r.pictures}, the longest: ${[...r.slow].sort((x, y) => y.gap - x.gap).slice(0, 10).map((x) => `${x.gap} at ${x.at.join(',')} (own ${x.own})`).join('  ')}`);
    if (p) {
      const at = new Map(p.nodes.map((n) => [n.id, n])), self = new Map(), all = p.timeDeltas.reduce((a, b) => a + b, 0);
      p.samples.forEach((id, i) => { const { functionName: f, url: u, lineNumber: l } = at.get(id).callFrame, k = `${f || '(no name)'} ${u.split('/').at(-1).split('?')[0]}:${l + 1}`; self.set(k, (self.get(k) ?? 0) + p.timeDeltas[i]); });
      console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `    ${(100 * v / all).toFixed(1).padStart(5)}%  ${k}`).join('\n')); if (arg('json')) writeFileSync(`${arg('json')}.${name}.cpuprofile`, JSON.stringify(p));
    }
    if (!flight) for (const k of each) {
      const a = await ask(run('still(30)')), n = await ask(run(`cut('${k}')`)), b = await ask(run('still(30)')); await ask(run('puts()')); const c = await ask(run('still(30)')); (spot.cuts ??= {})[k] = { n, before: a, without: b, after: c };
      const d = (f) => `${f(a).toFixed(1)} and ${f(c).toFixed(1)} with, ${f(b).toFixed(1)} without`; console.log(`  ${k.padEnd(9)} ${n ? '' : 'NOTHING FOUND TO LEAVE OUT  '}chip ${d((x) => x.chip.mid)};  own ${d((x) => x.own.mid)};  many ${d((x) => x.many)};  draws ${a.draws}, ${b.draws}`);
    }
    if (arg('tell')) { const l = JSON.parse(await ask(`JSON.stringify((window[${JSON.stringify(arg('tell'))}] ?? []).splice(0))`)); spot.told = l; console.log(`  ${arg('tell')}: ${l.length}\n${l.slice(0, 80).map((x) => `    ${typeof x === 'string' ? x : Object.values(x).join('  ')}`).join('\n')}`); }
    if (arg('shots')) { mkdirSync(arg('shots'), { recursive: true }); const { data } = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(arg('shots'), `${name}.png`), Buffer.from(data, 'base64')); }
    if (arg('json')) writeFileSync(arg('json'), JSON.stringify(out, null, 1)); /* (after each, so that a run cut short keeps what it has) */
  } catch (e) { console.log(`${name}: NOT MEASURED: ${e.message.slice(0, 3000)}`); process.exitCode = 1; }
}, { free: !has('capped'), lets: true });
