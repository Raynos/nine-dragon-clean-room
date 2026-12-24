// A player with a person's pace, by real keys, in a page that is already open: he goes to the nearest man, strikes, and parries when a blow is about to
// land. The lens is turned to that man by the script, as a mouse would. For whoever wants to see a fight of the open city through to its end.
//
//   node tools/zone/by-keys.mjs <address> den=west-market.toll most=55     beats that gang (without `den`: whoever is awake); says how it went, as JSON
//   node tools/zone/by-keys.mjs <address> hold=KeyW until='one.game.hero.pos.z>14' most=12     holds one key down until that is true in the page
//   ... parry=0.5                                                          sees only every second blow coming (1 without it: he sees them all)
//   ... sees=screen hand=fair  (or hand=slow)  a person's hand, who misses some of the signs: this says how hard a fight is
//   ... sees=screen                                                        knows a blow only by what is drawn, and answers as late as a person does (`eyes`)
//
// `sees=screen` is the fair one: say with it how hard a fight is. Without it he asks the fight itself when a blow lands, which only shows that it can end.
//
// <address>: of the browser, `agent-browser --session <yours> get cdp-url`. Its own `keydown` sends no `code`, and the game reads the code: walking with it
// does nothing. Whoever has a Playwright page takes `eyes` from here: import { eyes } from './by-keys.mjs'.
import { pathToFileURL } from 'node:url';

// A player who knows only what the screen shows. He presses the browser's real keys. Of a blow he knows the sign over the man (word and how full it is), the
// bar on top, or the arrow at the edge; he answers after a person's delay, with a person's error. Men he sees only when they are in the picture (a wall
// before them is not counted). The view is turned in code, but no faster than 200 degrees a second.
//   const e = eyes(p, say); await e.fight(secs)      fights until nobody is left for 3 s, he is down, or the time is over; gives {won, down, secs, blows, answers, missed, low, by}
// Whoever answers every sign is hurt by nobody, at any level: he shows that a fight can be won, and nothing about how hard it is. For that use one of these:
/** a person's hand: `fair` misses one sign in five, `slow` one in three and is late */
export const HANDS = { fair: { react: 280, error: 65, miss: .2 }, slow: { react: 380, error: 100, miss: .33 } };
export function eyes(p, say, o = {}) { // (`o`: one of HANDS, or numbers of your own. `strikes`: asked before each blow of his, for whoever reads more on the screen than the signs: the key he strikes with, 'KeyC' without it. `heeds`: he does what the page asks for in words, tools/zone/heeds.mjs)
  const MISS = o.miss ?? 0, REACT = o.react ?? 250, ERROR = o.error ?? 65, TURN = 3.5, gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const see = () => p.evaluate(() => { const g = window.one?.game, f = g?.fight; if (!g?.hero || !f) return null; const h = g.hero.pos, cam = g.camera, V = cam.position.constructor, shown = (e) => e && !e.hidden && e.getClientRects().length > 0;
    const men = f.foes.filter((m) => m.alive && m.awake && !m.yielded && !m.staged /* (a thing: a lever, a pipe. No name stands over it) */).map((m) => { const v = new V(m.pos.x, m.pos.y + 1.2, m.pos.z).project(cam); return { n: m.name, x: m.pos.x, y: m.pos.y, z: m.pos.z, d: Math.hypot(m.pos.x - h.x, m.pos.z - h.z), in: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1 }; }).filter((m) => m.in);
    const signs = [...document.querySelectorAll('.mmo-warn')].filter(shown).map((e) => ({ is: e.className.split(' ')[1], word: e.querySelector('span')?.textContent ?? '', k: Number(/scaleY\(([\d.]+)/.exec(e.querySelector('i')?.style.transform ?? '')?.[1] ?? 0), at: e.style.transform }));
    const c = document.querySelector('.mmo-target:not([hidden]) .mmo-cast.on'), t = c?.lastElementChild?.textContent ?? ''; if (shown(c) && t !== 'Staggered') signs.push({ is: /parry/i.test(t) ? 'parry' : /slide|dodge/i.test(t) ? 'dodge' : /jump/i.test(t) ? 'jump' : /clear/i.test(t) ? 'clear' : /hide|sight/i.test(t) ? 'hide' : 'watch', word: t, k: Number(/scaleX\(([\d.]+)/.exec(c.firstElementChild?.style.transform ?? '')?.[1] ?? 0), at: 'bar' });
    const arrows = [...document.querySelectorAll('.mmo-pointer.foe:not(.in)')].filter(shown).map((e) => ({ hot: e.classList.contains('hot'), turn: Number(/rotate\(([-\d.]+)/.exec(e.querySelector('i')?.style.transform ?? '')?.[1] ?? 0), m: parseInt(e.querySelector('span')?.textContent ?? '99', 10) }));
    return { x: h.x, y: h.y, z: h.z, yaw: g.cam.yaw, hp: Math.round(f.fighter.hp), max: Math.round(f.fighter.maxHp), dead: f.fighter.down || !f.fighter.alive || f.fighter.hp <= 0, fighting: !!f.fighting, men, signs, arrows, talk: !!window.one.words?.talking, /* (Captain Yip's thrust is stopped, and she pushes on: one leans the way it goes) */ leans: !!window.one.playing?.fight?.leans, left: document.querySelector('.mmo-target:not([hidden]) strong')?.textContent ?? '' }; }).catch(() => null);
  const down = new Set(), hold = async (k, on) => { if (down.has(k) === on) return; if (on) down.add(k); else down.delete(k); await p.keyboard[on ? 'down' : 'up'](k); }, free = async () => { for (const k of [...down]) await hold(k, false); }, tap = async (k, ms = 55) => { await p.keyboard.press(k, { delay: ms }); };
  let turned = Date.now(); const turn = async (by) => { const now = Date.now(), most = TURN * Math.min(0.12, (now - turned) / 1000); turned = now; await p.evaluate((q) => window.one.game.cam.turn(-q, 0), Math.max(-most, Math.min(most, by))).catch(() => {}); }, to = (s, x, z) => { const a = Math.atan2(-(x - s.x), -(z - s.z)) - s.yaw; return Math.atan2(Math.sin(a), Math.cos(a)); };
  const fight = async (secs, until) => { const c = Date.now(), r = { won: false, down: false, blows: 0, answers: 0, missed: 0, late: 0, hits: [], low: 9999, by: {} }; let lean = null, seen = null, planned = null, lastCut = 0, quiet = 0, hp = null, cutGap = 420, was = null, aside = 0;
    while (Date.now() - c < secs * 1000) { const s = await see(), now = Date.now(); if (!s) { await p.waitForTimeout(50); continue; } r.low = Math.min(r.low, s.hp); r.end = s.hp; r.max = s.max; if (s.dead) { r.down = true; break; } if (until?.(s)) break;
      if (hp !== null && s.hp < hp - 0.5) { const w = seen?.word || s.signs[0]?.word || 'no sign'; r.hits.push([w, Math.round(hp - s.hp)]); r.by[w] = (r.by[w] ?? 0) + Math.round(hp - s.hp); } hp = s.hp;
      // (a lean is known as late as a sign, and missed as often)
      if (s.leans) { lean ??= { t0: now, does: Math.random() >= MISS }; await hold('KeyW', false); await hold('KeyS', lean.does && now - lean.t0 >= REACT); await p.waitForTimeout(12); continue; } if (lean) { lean = null; await hold('KeyS', false); }
      if (o.heeds && await o.heeds({ s, now, p, hold, tap, turn, to, free, REACT, r, hurt: r.hits.length })) { await p.waitForTimeout(12); continue; }
      // the sign nearest to landing; a new one is one whose filling began again
      const g = [...s.signs].sort((a, b) => b.k - a.k)[0]; if (!g) { if (seen && now - seen.last > 120) seen = planned = null; } else if (!seen || g.k < seen.k - 0.15 || g.word !== seen.word) { seen = { word: g.word, is: g.is, k: g.k, k0: g.k, t0: now, last: now, done: Math.random() < MISS }; if (seen.done) r.missed++; planned = null; } else { seen.k = g.k; seen.last = now; }
      // he has understood it after his delay, and then goes by how fast it fills
      if (seen && !seen.done && now - seen.t0 >= REACT) { const v = (seen.k - seen.k0) / Math.max(1, seen.last - seen.t0); if (v > 0 && planned === null) planned = seen.last + (1 - seen.k) / v - (o.ahead ?? 130) + ERROR * gauss();
        if (planned !== null && now >= planned - 12) { seen.done = true; await hold('KeyW', false); r.answers++; if (o.heeds && (seen.is === 'hold' || seen.is === 'parry')) await o.heeds.stands({ p, hold, see, is: seen.is, word: seen.word, now }); else if (seen.is === 'parry') await tap('KeyX', 80); else if (seen.is === 'dodge' || seen.is === 'clear') { await hold('KeyS', true); await tap('ShiftLeft', 60); await hold('KeyS', false); } else if (seen.is === 'jump') await tap('Space', 90); else await tap('KeyX', 80); continue; } }
      const f = s.men.sort((a, b) => a.d - b.d)[0], waits = (ms) => planned !== null && !seen?.done && planned - now < ms;
      if (!f) { await hold('KeyW', false); const a = s.arrows.sort((q, w) => q.m - w.m)[0]; if (a) { /* (straight behind him: round he goes, whichever way. Ahead and too far off for the picture: he goes there) */ const t = Math.atan2(Math.sin(a.turn), Math.cos(a.turn)); quiet = 0; if (Math.abs(t) < 0.5 && a.m > 3) { await turn(-t); await hold('KeyW', true); if (!was || Math.hypot(s.x - was.x, s.z - was.z) > 0.4) was = { x: s.x, z: s.z, t: now }; else if (now - was.t > 600) { /* (something stands in his way: a step aside, and a longer one the other way) */ const k = aside++ % 2 ? 'KeyA' : 'KeyD'; await hold(k, true); await p.waitForTimeout(350 + 250 * Math.min(aside, 5)); await hold(k, false); was = null; } await p.waitForTimeout(16); continue; } await turn(Math.abs(t) > 1.6 ? (t < 0 ? 1.5 : -1.5) : -Math.sin(t) * 1.5 || 0.4); } else if (!s.fighting) { quiet ||= now; if (now - quiet > 3000) { r.won = !!r.met; break; } } else await turn(0.6); await p.waitForTimeout(16); continue; }
      quiet = 0; r.met = true; const b = to(s, f.x, f.z), near = f.d < 2.1, goes = !near && Math.abs(b) < (o.still ? 1.2 : 0.7) && !waits(160); /* (`still`: as on glass, where the thumb steers and the lens is left to the game as long as the man is in the picture) */ if (!o.still || Math.abs(b) > 0.9) await turn(b); await hold('KeyW', goes); if (o.still) { await hold('KeyA', goes && b > 0.35); await hold('KeyD', goes && b < -0.35); } if (near && Math.abs(b) < (o.still ? 1.6 : 0.6) && now - lastCut > cutGap && !waits(260) && (!o.heeds || o.heeds.cuts(now))) { lastCut = now; cutGap = 360 + Math.random() * 160; r.blows++; await tap(o.strikes ? await o.strikes(p) : 'KeyC', 40); } await p.waitForTimeout(12); }
    await free(); r.secs = +((Date.now() - c) / 1000).toFixed(1); return r; };
  /** walks to a place at a person's turning speed; fights whoever comes near in between when `wars` */
  const walk = async (x, z, near, secs, q = {}) => { if (!Number.isFinite(x + z)) throw new Error(`no place to walk to: ${x}, ${z}`); /* (it would turn the lens by NaN, and the page breaks) */ const c = Date.now(); let last = null, still = Date.now(), side = 0, s = null; while (Date.now() - c < secs * 1000) { s = await see(); if (!s) { await p.waitForTimeout(60); continue; } const d = Math.hypot(x - s.x, z - s.z); if (d < near || q.until && await q.until()) break; if (s.dead) break;
      if (q.wars && (s.signs.length || s.men.some((m) => m.d < 9 && s.fighting))) { await free(); const r = await fight(q.wars); say(`   a fight on the way: ${JSON.stringify(r)}`); still = Date.now(); last = null; if (r.down) break; continue; }
      if (!last || Math.hypot(s.x - last.x, s.z - last.z) > 0.5) { last = s; still = Date.now(); } const a = to(s, x, z); await turn(a); await hold('KeyW', Math.abs(a) < 1); if (q.run && d > 12 && Math.abs(a) < 0.3 && Date.now() - (walk.ran ?? 0) > 1400) { walk.ran = Date.now(); await tap('ShiftLeft', 50); }
      if (Date.now() - still > 900) { const k = side++ % 2 ? 'KeyA' : 'KeyD'; await hold(k, true); await p.waitForTimeout(400 + 150 * side); await hold(k, false); if (side % 3 === 0 && !q.flat) await tap('Space', 80); still = Date.now(); } await p.waitForTimeout(12); }
    await free(); s = await see(); return { ...s, d: s ? Math.hypot(x - s.x, z - s.z) : 99, took: (Date.now() - c) / 1000, side }; };
  return { see, fight, walk, free, tap, hold, turn };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
async function main() {
const [url, ...rest] = process.argv.slice(2), o = Object.fromEntries(rest.map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; })), most = Number(o.most ?? 55), sees = Number(o.parry ?? 1);
if (!/^wss?:/.test(url ?? '')) { console.error('Give the address of the browser first: agent-browser --session <yours> get cdp-url'); process.exit(1); }
const ws = new WebSocket(url), waits = new Map(), nap = (ms) => new Promise((k) => setTimeout(k, ms)); let id = 0;
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('no browser answers there')); });
ws.onmessage = (m) => { const d = JSON.parse(m.data); waits.get(d.id)?.(d); waits.delete(d.id); };
const send = (method, params = {}, sessionId) => new Promise((ok) => { waits.set(++id, ok); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
const page = (await send('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && /^http/.test(t.url)); if (!page) { console.error('no page is open there'); process.exit(1); }
const s = (await send('Target.attachToTarget', { targetId: page.targetId, flatten: true })).result.sessionId;
const key = (type, code) => { const letter = /^Key[A-Z]$/.test(code) ? code[3] : null, name = letter?.toLowerCase() ?? (code === 'Space' ? ' ' : code.replace(/(Left|Right)$/, '')); return send('Input.dispatchKeyEvent', { type, key: name, code, windowsVirtualKeyCode: letter ? letter.charCodeAt(0) : code === 'Space' ? 32 : code.startsWith('Shift') ? 16 : 0, ...(type === 'keyDown' && name.length === 1 ? { text: name } : {}) }, s); };
const tap = async (code) => { await key('keyDown', code); await nap(45); await key('keyUp', code); }, ask = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true }, s)).result?.result?.value;
/** the little of a Playwright page that `eyes` needs, over the debugger address */
const asPage = { evaluate: async (f, arg) => { const r = await send('Runtime.evaluate', { expression: `(${f})(${JSON.stringify(arg) ?? ''})`, returnByValue: true, awaitPromise: true }, s); if (!r.result || r.result.exceptionDetails) throw new Error('the page gave no answer'); return r.result.result.value; }, waitForTimeout: nap, keyboard: { down: (k) => key('keyDown', k), up: (k) => key('keyUp', k), press: async (k, { delay = 45 } = {}) => { await key('keyDown', k); await nap(delay); await key('keyUp', k); } } };
const from = Date.now(), secs = () => +((Date.now() - from) / 1000).toFixed(1);
if (o.hold) {
  await key('keyDown', o.hold); let is = false; while (!is && secs() < most) { is = await ask(`(()=>{try{return !!(${o.until ?? 'false'})}catch{return false}})()`) === true; if (!is) await nap(40); } await key('keyUp', o.hold); console.log(JSON.stringify({ is, secs: secs() }));
} else if (o.sees === 'screen') {
  const left = async () => (o.den ? await ask(`one.game.fight.dens.of(${JSON.stringify(o.den)}).filter((x)=>x.alive&&!x.yielded).length`) : 0), e = eyes(asPage, () => {}, HANDS[o.hand]), was = await left(); let all = null;
  if (o.den) { const at = await ask(`(()=>{const p=one.game.hero.pos,m=one.game.fight.dens.of(${JSON.stringify(o.den)}).filter((x)=>x.alive).sort((a,b)=>Math.hypot(a.pos.x-p.x,a.pos.z-p.z)-Math.hypot(b.pos.x-p.x,b.pos.z-p.z))[0];return m?{x:m.pos.x,z:m.pos.z}:null})()`); if (at) await e.walk(at.x, at.z, 2, 12, { until: async () => (await e.see())?.men.length > 0 }); }
  all = await e.fight(Math.max(1, most - secs())); const now = await left();
  console.log(JSON.stringify({ won: !all.down && (o.den ? was > 0 && now === 0 : all.won), met: o.den ? was > 0 : all.blows > 0, felled: all.down, secs: secs(), blows: all.blows, answers: all.answers, missed: all.missed, lowest: all.low, left: now, by: all.by }));
} else {
  const den = JSON.stringify(o.den ?? null), LOOK = `(()=>{const g=one.game,f=g.fight,p=g.hero.pos,d=(x)=>Math.hypot(x.pos.x-p.x,x.pos.z-p.z),all=f.foes.filter((x)=>x.alive&&!x.yielded),his=all.filter((x)=>${den}===null?x.awake:x.den===${den}),near=all.filter((x)=>x.awake||his.includes(x)).sort((a,b)=>d(a)-d(b))[0];
    if(near) g.cam.yaw=Math.atan2(p.x-near.pos.x,p.z-near.pos.z);
    const blow=f.director.tells.filter((t)=>!t.struck&&!t.done&&!t.cancelled).sort((a,b)=>a.strikeAt-b.strikeAt)[0];
    return {d:near?d(near):99,left:his.length,blow:blow?blow.strikeAt.toFixed(2):null,soon:blow?blow.strikeAt-f.time:9,down:f.fighter.down||!f.fighter.alive,hp:Math.round(f.fighter.hp)}})()`;
  let going = false, blows = 0, parries = 0, felled = false, low = Infinity, met = false, last = null; const seen = new Map();
  while (secs() < most) {
    const v = await ask(LOOK); if (!v) { await nap(100); continue; } last = v; low = Math.min(low, v.hp); met ||= v.left > 0; felled = v.down; if (felled || (met && !v.left)) break; if (!met) { await nap(200); continue; }
    if (v.blow !== null && !seen.has(v.blow)) seen.set(v.blow, Math.random() < sees);
    if (v.soon < 0.24 && seen.get(v.blow)) { await tap('KeyX'); parries++; continue; }
    if (v.d > 2.2) { if (!going) { await key('keyDown', 'KeyW'); going = true; } await nap(40); } else { if (going) { await key('keyUp', 'KeyW'); going = false; } await tap('KeyC'); blows++; await nap(60); }
  }
  if (going) await key('keyUp', 'KeyW'); console.log(JSON.stringify({ won: met && !last.left && !felled, met, felled, secs: secs(), blows, parries, lowest: low, left: last?.left ?? null }));
}
ws.close();
}
