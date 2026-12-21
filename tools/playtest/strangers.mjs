// The strangers' test, its pictures: can somebody who has never been here tell which way to go, with no marker on the screen?
//   node tools/playtest/strangers.mjs <page> <out> [+m] [quest ...]     page: a dev server's address; out: a folder
// +7: every spot 7 m further along its walk than it would be, for viewers who are to see other pictures than the last.
// For each walk of a quest it stops where the walk begins, at every turn of it and every 40 m between, hides the marker, the box
// and the hero, and takes four square pictures at head height that go once round: A to D, each to the right of the last. Which
// one is ahead is different each time, so a picture never says where to go by where it points.
// out/NN.jpg and out/questions.json are for the viewers; out-key/key.json has the answers and is not.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const [page, out, ...rest] = process.argv.slice(2), only = rest.filter((a) => !a.startsWith('+')), ALONG = Number(rest.find((a) => a.startsWith('+')) ?? 0), quests = only.length ? only : ['covered-road', 'doors-that-stick', 'every-lantern-leans', 'the-nineteenth-step', 'weighing-the-kitchen'];
if (!page || !out) { console.error('node tools/playtest/strangers.mjs <page> <out> [quest ...]'); process.exit(1); }
const ab = (...a) => execFileSync('agent-browser', a, { encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, AGENT_BROWSER_SESSION: process.env.AGENT_BROWSER_SESSION ?? 'v2-strangers' } }).trim();
const run = (js) => { const r = ab('eval', js); try { return JSON.parse(JSON.parse(r)); } catch { try { return JSON.parse(r); } catch { throw new Error(r.slice(0, 600)); } } };
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const SIDE = 640, TURN = (30 * Math.PI) / 180, APART = 7, STRAIGHT = 40, ON = 10, SHORT = 12, EDGE = (12 * Math.PI) / 180;

/** in the page: every walk of the quest, as [what the box says, what was said last, where they stop: point, the way they face, the way to go] */
const walks = (id, from) => `(() => {
  const g = __city.play.game, q = g.log.quests.find((x) => x.id === '${id}'), nav = g.nav, out = [];
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const from = ${JSON.stringify(from)}; let here = from?.here ?? { ...__city.hero.pos }, face = from?.face ?? __city.cam.yaw + Math.PI, heard = from?.heard ?? null;
  const said = (beats) => { for (const b of beats ?? []) if (typeof b === 'string') heard = b; else if (b.say) said(b.say); else if (b.choose) said(b.choose[0].then); };
  q.steps.forEach((s, n) => {
    g.log.save.on[q.id] = n;
    const l = s.goal;
    const who = l.do === 'talk' || l.do === 'shop' ? g.folk.spot(l.to, g.log.stands(l.to)) : null;
    const where = who ?? (l.do === 'fight' ? g.at(l.den) : l.do === 'carry' ? g.at(l.to) : l.do === 'ride' ? null : l.leap ? g.at(l.leap) : l.at ? g.at(l.at) : null);
    said(s.start);
    let goal = where;
    if (l.do === 'ride') { const r = __city.rides.get(l.line), st = [...r.spec.stops].sort((a, b) => flat(a.at, here) - flat(b.at, here))[0]; 
      // (to the nearest of the train's doors: the middle of each car)
      const c = r.spec.corners, i = c.findIndex((a, k) => c[k + 1] && Math.abs(flat(a, st.at) + flat(st.at, c[k + 1]) - flat(a, c[k + 1])) < 0.05), y = to(c[i], c[i + 1]), n = (r.spec.cars ?? 1) - 1, near = nav.nearest(here, 4);
      const doors = Array.from({ length: n + 1 }, (_, k) => (k - n / 2) * (r.spec.pitch ?? 0)).map((d) => nav.nearest({ x: st.at.x + Math.sin(y) * d, y: st.at.y, z: st.at.z + Math.cos(y) * d }, 6)).filter(Boolean);
      const far = (d) => { const w = nav.path(near, d); return w ? [near, ...w].slice(1).reduce((m, p, k) => m + flat([near, ...w][k], p), 0) : Infinity; };
      goal = doors.sort((a, b) => far(a) - far(b))[0]; }
    const a = goal && nav.nearest(here, 4), b = goal && nav.nearest(goal, 4), way = a && b && nav.path(a, b);
    if (way) {
      const SHORT = l.do === 'ride' ? 3 : ${SHORT}, pts = [a, ...way], len = pts.slice(1).reduce((m, p, i) => m + flat(pts[i], p), 0);
      if (len > SHORT) {
        const on = (from, i) => { let left = ${ON}, at = from; for (let k = i; k < pts.length; k++) { const d = flat(at, pts[k]); if (d >= left) { const t = left / d; return { x: at.x + (pts[k].x - at.x) * t, z: at.z + (pts[k].z - at.z) * t }; } left -= d; at = pts[k]; } return at; };
        const stops = []; let since = Infinity, gone = 0, dir = face;
        for (let i = 0; i + 1 < pts.length; i++) {
          const go = to(pts[i], on(pts[i], i + 1)), l = flat(pts[i], pts[i + 1]);
          if (i === 0 || (off(go, dir) > ${TURN} && since > ${APART} && len - gone > SHORT)) { stops.push({ p: pts[i], face: dir, go }); since = 0; }
          dir = to(pts[i], pts[i + 1]);
          for (let w = ${STRAIGHT} - since; w < l - 8 && len - gone - w > SHORT; w += ${STRAIGHT}) { const t = w / l, p = nav.nearest({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t, z: pts[i].z + (pts[i + 1].z - pts[i].z) * t }, 4); if (p) { stops.push({ p, face: dir, go: to(p, on(p, i + 1)) }); since = -w; } }
          since += l; gone += l;
        }
        // (and always where the platform is reached: which of its edges is the door?)
        if (l.do === 'ride' && pts.length > 2) { const k = pts.length - 2, p = pts[k]; if (flat(stops.at(-1).p, p) > 2 && flat(p, pts[k + 1]) > SHORT) stops.push({ p, face: to(pts[k - 1], p), go: to(p, pts[k + 1]) }); }
        // further along: the same walk, the same way ahead as from there
        const walk = (m) => { let left = m; for (let k = 0; k + 1 < pts.length; k++) { const d = flat(pts[k], pts[k + 1]); if (left <= d) { const t = left / d, p = [0, 1, 2].map((j) => { const key = 'xyz'[j]; return pts[k][key] + (pts[k + 1][key] - pts[k][key]) * t; }); return { p: nav.nearest({ x: p[0], y: p[1], z: p[2] }, 4), k }; } left -= d; } return null; };
        const done = (p) => { let m = 0, best = Infinity, at = 0; for (let k = 0; k + 1 < pts.length; k++) { const d = flat(pts[k], pts[k + 1]); for (let u = 0; u <= d; u += 0.5) { const t = d ? u / d : 0, q = { x: pts[k].x + (pts[k + 1].x - pts[k].x) * t, z: pts[k].z + (pts[k + 1].z - pts[k].z) * t }, f = flat(p, q); if (f < best) { best = f; at = m + u; } } m += d; } return at; };
        for (const st of stops) {
          const m = done(st.p) + ${ALONG}, to2 = ${ALONG} && m < len - ${SHORT} ? walk(m) : null;
          if (to2?.p) { st.p = to2.p; st.face = to(pts[to2.k], pts[to2.k + 1]); st.go = to(st.p, on(st.p, to2.k + 1)); }
          // what the box says here, and whether somebody has called out by now
          const c = s.close && g.at(s.close.at), near = c && Math.hypot(st.p.x - c.x, (st.p.y - c.y) * 2, st.p.z - c.z) < s.close.m;
          st.text = near ? s.close.text : s.text; st.heard = s.call && Math.hypot(st.p.x - b.x, (st.p.y - b.y) * 1.5, st.p.z - b.z) < s.call.m ? s.call.say : heard;
        }
        out.push({ n, len, stops }); face = dir;
      }
    }
    if (l.do === 'ride') here = g.at(l.to); else if (l.leap) here = g.at(l.at); else if (b) here = b;
    if (l.do === 'talk') said(l.say); if (l.do === 'scene') said(l.say); said(s.end);
  });
  return JSON.stringify({ out, end: { here, face, heard } });
})()`;

/** in the page: everybody where step n has them, the game held, nothing over the picture, the lens in our hands */
const hold = (id, n, p) => `(() => {
  const c = __city, g = c.play.game, f = g.folk;
  g.log.save.on['${id}'] = ${n}; g.log.tick = () => {};
  for (const b of f.bodies) { const at = g.log.stands(b.person.id), t = f.to.get(b.person.id); if (t.at !== at) { t.at = at; t.way = null; b.pos = f.spot(b.person.id, at); } }
  // (not from inside somebody's head: beside them, where the hero would stand)
  let p = { x: ${p.x}, y: ${p.y}, z: ${p.z} };
  for (let a = 0; a < 16 && f.bodies.some((b) => Math.hypot(b.pos.x - p.x, b.pos.y - p.y, b.pos.z - p.z) < 1.8); a++) p = g.nav.nearest({ x: ${p.x} + Math.sin(a) * 2.4, y: ${p.y}, z: ${p.z} + Math.cos(a) * 2.4 }, 1) ?? p;
  c.play.hud.paused = false; c.hero.teleport({ x: p.x, y: p.y + 0.05, z: p.z });
  if (!window.__held) {
    window.__held = { yaw: 0, p: null };
    const s = document.createElement('style'); s.textContent = 'body > *:not(canvas) { visibility: hidden !important } body > *:not(canvas) * { visibility: hidden !important }'; document.head.append(s);
    const cam = c.cam; Object.defineProperty(cam, 'heroShown', { get: () => false });
    cam.update = () => { const h = window.__held; if (!h.p) return; Object.assign(cam.eye, h.p); cam.look.yaw = h.yaw; cam.look.pitch = -0.03; cam.roll = 0; cam.fov = 90; };
  }
  window.__held.p = { x: p.x, y: p.y + 1.65, z: p.z };
  return JSON.stringify(1);
})()`;

rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true }); mkdirSync(`${out}-key`, { recursive: true });
ab('set', 'viewport', String(SIDE), String(SIDE));
const questions = [], key = []; let seed = 7, end = null;
for (const id of quests) {
  ab('open', `${page}?city=1&stack=0&go=1${id === 'covered-road' ? '&new=1' : `&quest=${id}`}`);
  for (let i = 0; i < 200; i++) { if (ab('eval', "document.body.classList.contains('playing') && !!window.__city?.play").includes('true')) break; sleep(500); }
  ab('eval', "import('/src/quests/lines.ts').then((m) => { window.__lines = m; })"); sleep(500);
  const all = run(walks(id, end)); end = all.end;
  for (const w of all.out) for (const s of w.stops) {
    const nn = String(questions.length + 1).padStart(2, '0'), k = (seed = (seed * 13 + 5) % 64) % 4, shots = [];
    run(hold(id, w.n, s.p)); sleep(1600);
    ab('eval', '__city.play.hud.paused = true');
    // the panel `i` looks i quarter turns to the right of the first, and the first is `k` quarter turns to the left of the way they face
    for (let i = 0; i < 4; i++) {
      ab('eval', `window.__held.yaw = ${s.face + Math.PI} - ${((i - k) * Math.PI) / 2}`); sleep(450);
      shots.push(`${out}/${nn}-${'ABCD'[i]}.png`); ab('screenshot', shots[i]);
    }
    execFileSync('magick', ['montage', ...shots.flatMap((f, i) => ['-label', 'ABCD'[i], f]), '-tile', '4x1', '-geometry', '+6+4', '-font', process.env.FONT ?? '/System/Library/Fonts/Supplemental/Arial.ttf', '-pointsize', '34', '-quality', '86', `${out}/${nn}.jpg`]);
    for (const f of shots) rmSync(f);
    const right = ((((s.face - s.go) % (2 * Math.PI)) + 2 * Math.PI) / (Math.PI / 2)) % 4, at = (right + k) % 4, best = Math.round(at) % 4, near = at - Math.round(at), also = Math.abs(near) > 0.5 - EDGE / (Math.PI / 2) ? (best + (near > 0 ? 1 : 3)) % 4 : null;
    questions.push({ picture: `${nn}.jpg`, box: s.text, heard: s.heard, cameFrom: 'ABCD'[(k + 2) % 4] });
    key.push({ picture: `${nn}.jpg`, quest: id, step: w.n, box: s.text, right: ['ABCD'[best], ...(also === null ? [] : ['ABCD'[also]])], at: [s.p.x, s.p.y, s.p.z].map((v) => +v.toFixed(1)), left: Math.round(w.len) });
    console.log(nn, id, s.text, '->', key.at(-1).right.join(' or '), key.at(-1).at.join());
  }
}
const said = JSON.parse(JSON.parse(ab('eval', "JSON.stringify(Object.fromEntries(Object.values(window.__lines).filter((v) => v && typeof v === 'object').flatMap((v) => Object.entries(v)).filter(([, v]) => v && v.text).map(([k, v]) => [k, [v.who, v.text.replace(/\\[[^\\]]*\\]\\s*/g, '')]])))")));
for (const q of questions) q.heard = said[q.heard] ? `${said[q.heard][0]}: ${said[q.heard][1]}` : null;
writeFileSync(`${out}/questions.json`, JSON.stringify(questions, null, 1)); writeFileSync(`${out}-key/key.json`, JSON.stringify(key, null, 1));
console.log(`${questions.length} pictures in ${out}, the answers in ${out}-key`);
