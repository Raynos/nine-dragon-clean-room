// Plays a walk (tools/walks/<name>.mjs) in the built game with the browser's real keys, and says what held and what did not. No picture is drawn.
// Builders start it on GitHub's machines, four at once, without waiting here:   node tools/walk-there.mjs kite-roofs [commit] [part,part]
//
//   node tools/walk.mjs kite-roofs site [part,part]           here, from the folder with the built game (walk.yml does this)
//   node tools/walk.mjs kite-roofs https://...  [part,part]   in the public game at that address. A walk that `opens`, `sets` or `brings` something can't be played there
//   node tools/walk.mjs --prepare kite-roofs game             before it is built: opens the walk's districts in that checkout and writes vite.walk.config.ts. Never in a shared one
//
// TIME. Without a graphics chip a machine makes 20 to 50 pictures a second, not evenly, and the game slows down under 10. So the page's time is held here:
// each picture is a sixtieth of a second, and the page goes on by as many as the player waits for. Between two waits the game stands still. So he is as
// quick, and his enemies too, as on a machine that keeps up. `Date.now()` in a walk is that time as well; REAL=1 lets both run as they like.
// What a page does by the wall clock (it loads, a voice speaks, a film runs) is not held, and the walk never goes faster than that clock.
//
// A WALK exports its parts, [name, most seconds, async (w) => ...], as default. The first part opens the page, with w.open() or w.arrives('kite-roofs/stop'); one that fails or takes too long doesn't stop the next.
//   export const save = 'after-mission-6'     a save of tools/saves (without it he is new), with   export const as = { level: 17, coins: 600, learned: ['slide'] }
//   export const opens = ['kite-roofs']       districts that are still shut and are opened for this walk alone
//   export const reads = [['src/districts/west-market/where.ts', 'SHUT: boolean = true', 'SHUT: boolean = false']]   and a smaller thing that is shut: there, one text for another
//   export const sets = [['src/zone/open/x.ts', 'closed: true, ', '']]   words of the game that are others for this walk alone: for what is still shut in another way
//   export const brings = ['tests/one/m14-player.ts']   modules that go into the page with the game, and share its own ones: in a part,
//                                             await w.p.evaluate(async (at) => { const { player } = await import(at); ... }, w.brings['tests/one/m14-player.ts'])
//   export const url = '?m=9'                 another page than the city (a mission that is still shut opens too); export const size = { width, height }
//   export const first = () => { ... }        runs in every page before the game's own scripts, as for what must be heard from the first moment on
//   export const touch = true                 a phone: fingers instead of keys (w.finger, w.tap, w.thumb), 844 by 390 unless `size` says otherwise
// What `w` has is below, from `const w`. `w.p` is the Playwright page (its waits and key presses go by the page's time), `w.e` the player of tools/zone/by-keys.mjs.
// The repo and the log are public: no names, no paths of your own machine.
// Nothing is drawn, and with WebGL not even shaders are made: so the city stands in half a minute. WEBGPU=1 makes them, which takes minutes, and the software chip gets lost at times.
// It needs playwright-core (PLAYWRIGHT_PATH) and Chrome (CHROME).
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { NO_PICTURE, WEBGPU, serve } from './built-page.mjs';
import { eyes, HANDS } from './zone/by-keys.mjs';
import { lately, SAYS } from './zone/lately.mjs';

const HERE = import.meta.dirname, words = process.argv.slice(2), prepares = words[0] === '--prepare'; if (prepares) words.shift();
const [name, where, only] = words, file = join(HERE, 'walks', `${name}.mjs`);
if (!name || !where || !existsSync(file)) { console.error(`usage: node tools/walk.mjs <walk> <folder of the built game> [part,part]\nwalks: ${existsSync(join(HERE, 'walks')) ? readdirSync(join(HERE, 'walks')).map((f) => f.replace(/\.mjs$/, '')).join(', ') : 'none'}`); process.exit(2); }
const walk = await import(pathToFileURL(file).href), PARTS = walk.default;
if (/^https:/.test(where) && [walk.sets, walk.brings].some((x) => x?.length)) { console.error(`${name} changes or brings something: it can't be played in the public game`); process.exit(2); }

/** the modules it brings, and where they lie in the built game */ const BRINGS = Object.fromEntries((walk.brings ?? []).map((path, i) => [path, `/next/assets/walk-${i}.js`]));
if (prepares) {
  for (const id of walk.opens ?? []) {
    const card = join(resolve(where), 'src/districts', id, 'card.ts'), text = readFileSync(card, 'utf8');
    if (/^\s*open: true/m.test(text)) { console.log(`${id} is open already`); continue; }
    const now = text.replace(/\bstops: \{/, 'open: true, stops: {'); if (now === text) { console.error(`${id}: no "stops: {" in its card.ts, so it can't be opened`); process.exit(1); }
    writeFileSync(card, now); console.log(`${id} is opened for this walk`);
  }
  for (const [path, was, is] of walk.sets ?? []) {
    const file = join(resolve(where), path), text = readFileSync(file, 'utf8');
    if (text.split(was).length !== 2) { console.error(`${path}: "${was}" stands there ${text.split(was).length - 1} times and not once, so the walk can't change it`); process.exit(1); }
    writeFileSync(file, text.replace(was, () => is)); console.log(`${path}: "${was}" is "${is}" for this walk`);
  }
  for (const [path, was, now] of walk.reads ?? []) {
    const at = join(resolve(where), path), text = readFileSync(at, 'utf8'); if (text.includes(now)) { console.log(`${path} says "${now}" already`); continue; }
    if (text.split(was).length !== 2) { console.error(`${path} has not exactly one "${was}"`); process.exit(1); } writeFileSync(at, text.replace(was, () => now)); console.log(`${path} says "${now}" for this walk`);
  }
  for (const path of Object.keys(BRINGS)) if (!existsSync(join(where, path))) { console.error(`this commit has no ${path}, which the walk brings`); process.exit(1); }
  // (as parts of the same build they get the page's own modules, not copies of them)
  writeFileSync(join(where, 'vite.walk.config.ts'), `import config from './vite.pages.config';
const its = config.build!.rolldownOptions! as { input: Record<string, string>; output: object; preserveEntrySignatures?: string };
Object.assign(its.input, ${JSON.stringify(Object.fromEntries(Object.keys(BRINGS).map((path, i) => [`walk-${i}`, resolve(where, path)])))});
${Object.keys(BRINGS).length ? `its.preserveEntrySignatures = 'strict'; Object.assign(its.output, { entryFileNames: (c: { name: string }) => (c.name.startsWith('walk-') ? 'assets/[name].js' : 'assets/[name]-[hash].js') });` : ''}
export default config;
`);
  process.exit(0);
}

/** HEARS=1: the page is not silent, as for a person, and the walk ends with the sounds it fetched (each file once; its whole size, although it may come in parts).
 *  The player skips some talks: a person who hears everything loads more. The browser itself stays mute */
const HEARS = !!process.env.HEARS, heard = new Map();
const hears = (r) => { const name = r.url().split('/').at(-1).split('?')[0]; if (r.status() >= 400 || !name.endsWith('.m4a')) return; const { 'content-range': part, 'content-length': size } = r.headers(); heard.set(name, Math.max(heard.get(name) ?? 0, Number(part?.split('/')[1]) || Number(size) || 0)); };
const REAL = !!process.env.REAL, STEP = 1000 / 60, clock = Date.now.bind(Date), T0 = clock(), rest = (ms) => new Promise((done) => { setTimeout(done, ms); });
/** ms of the page's time since the walk began */ let gone = 0;
if (!REAL) Date.now = () => T0 + gone;
let bad = 0; const fails = [];
const say = (...all) => console.log(`${((Date.now() - T0) / 1000).toFixed(1).padStart(6)} ${all.join(' ')}`);
const check = (what, ok, more = '') => { if (!ok) { bad++; fails.push(`${what}${more ? `: ${more}` : ''}`); } say(ok ? 'ok ' : 'NOT', what, more); return !!ok; };

/** Runs in the page before its own scripts: its pictures come when they are asked for */
const HELD = () => {
  // (each wait has its own place in the row: a walk may have two pairs of hands, and with one place for all the first of them waited for ever)
  let now = performance.now(), last = 0; const asked = new Map(), { port1, port2 } = new MessageChannel(); const row = []; port1.onmessage = () => row.shift()?.();
  window.requestAnimationFrame = (f) => { asked.set(++last, f); return last; }; window.cancelAnimationFrame = (id) => { asked.delete(id); };
  // (the game's pulse: whatever it plays, a film, a talk or a fight, it sets its renderer's count back once for each picture it works out. Behind the pause it works out none, and the machine makes thousands of empty ones)
  let beats = 0, still = 0; const listens = () => { const info = window.one?.game && window.one.screen?.renderer?.info; if (!info) { still = 0; return false; } if (!info.pulse) { const { reset } = info; info.pulse = true; info.reset = function (...a) { beats++; return reset.apply(this, a); }; } return true; };
  window.__held = async (n) => { for (; n > 0; n--) { now += 1000 / 60; const heard = beats, listening = listens(); for (const [id, f] of [...asked]) { if (!asked.delete(id)) continue; try { f(now); } catch (e) { reportError(e); } } await new Promise((r) => { row.push(r); port2.postMessage(0); }); if (beats !== heard) window.__pictures = { made: beats, at: performance.now() }; still = listening && beats && beats === heard ? still + 1 : 0; } return { still, paused: !!document.body?.classList.contains('paused'), /* a counter, his bag, a talk: the game rests while one is open */ open: [...document.querySelectorAll('.mmo-pane, [role=dialog], dialog[open]')].filter((e) => e.getClientRects().length).map((e) => (e.querySelector('strong, h1, h2')?.textContent || e.getAttribute('aria-label') || e.className).trim().slice(0, 40))[0] }; };
};

const pw = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? join(homedir(), '.cache/nine-dragon-tools/browsers/npm/node_modules/playwright-core'));
/** (an address instead of a folder: the public game itself, as whoever opens it gets it) */ const PUBLIC = /^https:/.test(where), server = PUBLIC ? null : await serve(where, undefined, { made: true }), ORIGIN = PUBLIC ? where.replace(/\/$/, '') : `http://127.0.0.1:${server.address().port}`, size = walk.size ?? (walk.touch ? { width: 844, height: 390 } : { width: 1280, height: 720 });
const executablePath = [process.env.CHROME, '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((path) => path && existsSync(path));
const browser = await pw.chromium.launch({ executablePath, args: ['--use-mock-keychain', '--password-store=basic', '--mute-audio', '--enable-unsafe-swiftshader', '--disable-gpu-rasterization', '--disable-accelerated-2d-canvas', ...(process.env.WEBGPU ? WEBGPU : [])] });

/** the save he begins with */
let row = null, kept = { cookies: [], origins: [] };
if (walk.save) {
  const file = JSON.parse(readFileSync(join(HERE, 'saves', `${walk.save}.json`), 'utf8')), all = structuredClone(file.kept), { level, coins, learned } = walk.as ?? {}; ({ row } = file);
  for (const [k, v] of Object.entries(all)) if (/\.hero\.1(\.was)?$/.test(k)) { const { person, gear } = v.parts; if (level) { Object.assign(person, { level, told: level, xp: 0 }); for (const g of Object.values(gear?.worn ?? {})) g.level = level; } if (coins !== undefined) person.coins = coins; /* (what the bosses have taught him) */ if (learned) v.parts.moves.learned = learned; }
  kept.origins = [{ origin: new URL(ORIGIN).origin, localStorage: Object.entries(all).map(([name, v]) => ({ name, value: typeof v === 'string' ? v : JSON.stringify(v) })) }];
}

const errors = new Set(); /** what w.newer began */ let after = null; let ctx = null, page = null, devtools = null, ends = Infinity, part = '', made = 0, spent = 0, waited = 0;
class Late extends Error {}
/** After so many ms without a single picture worked out the walk ends: whatever it said from there on would only follow from this one fault */ const STILL = 20_000; let stands = false; class Still extends Error {}
/** the fingers that are down, by a number each */ const fingers = new Map(), touches = (type, id, [x, y]) => devtools.send('Input.dispatchTouchEvent', { type, touchPoints: [{ id, x, y }] });
/** the page's time goes on by so many ms. Every wait of a walk ends here */
const wait = async (ms) => {
  if (stands) { gone += ms; throw new Still('the game stands still'); } if (Date.now() > ends) throw new Late('its time is over'); if (REAL) { await rest(ms); return; }
  const n = Math.max(1, Math.round(ms / STEP)), from = clock(); let here = false;
  try { here = await Promise.race([page?.evaluate((k) => (window.__held ? window.__held(k) : false), n) ?? false, rest(180_000).then(() => { throw new Error(`the page is stuck: ${n} pictures are not there after 180 s`); })]); } catch (e) { if (!/context|navigat|closed/i.test(String(e))) throw e; }
  gone += n * STEP; if (here) { made += n; spent += clock() - from; } const early = n * STEP - (clock() - from); if (early > 1) { waited += early; await rest(early); }
  if (here && here.still * STEP > STILL) { stands = true; check(`THE GAME STANDS STILL since ${((Date.now() - T0 - here.still * STEP) / 1000).toFixed(1)} s`, false, here.paused ? 'the pause menu is open, and nobody shuts it' : here.open ? `the window "${here.open}" is open, and the walk doesn't shut it: did E press something else than it meant?` : 'it works out no picture any more, and neither the pause menu nor a window is open'); throw new Still('the game stands still'); }
};
/** Playwright's page, whose own waits go by the page's time */
const held = (p) => {
  const press = async (key, { delay = 50 } = {}) => { await p.keyboard.down(key); await wait(delay); await p.keyboard.up(key); }, own = (o, more) => new Proxy(o, { get: (t, k) => { if (k in more) return more[k]; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  return own(p, { waitForTimeout: wait, keyboard: own(p.keyboard, { press }), mouse: own(p.mouse, { click: async (x, y, { delay = 50, button = 'left' } = {}) => { await p.mouse.move(x, y); await p.mouse.down({ button }); await wait(delay); await p.mouse.up({ button }); } }) });
};

/** Runs in the page: how it is with him. `den`: a gang, whose men are counted */
const IS = (den) => {
  const o = window.one, h = o?.game?.hero, who = o?.visit?.earner?.person, use = o?.playing?.use?.(), rows = document.body?.classList.contains('titled') ? [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width) : [];
  return { ready: !!h && !o.veiled && !document.body.classList.contains('loading'), city: document.body.classList.contains('mmo-on'), talks: !!o?.words?.talking, x: h?.pos.x, y: h?.pos.y, z: h?.pos.z, st: h?.st, use: use?.word ?? null, level: o?.haul?.level, coins: who?.coins, xp: who?.xp, hp: Math.round(o?.game?.fight?.fighter?.hp ?? 0),
    men: den ? (o?.game?.fight?.dens?.of?.(den) ?? []).filter((m) => m.alive && !m.yielded).length : 0, after: (o?.game?.fight?.foes ?? []).filter((m) => m.alive && m.awake && !m.yielded).length, beat: o?.run?.beat?.id, phase: o?.run?.phase, says: document.getElementById('wait')?.textContent ?? '',
    title: rows.map((b) => { const c = b.getBoundingClientRect(); return { text: b.textContent.trim(), x: c.x + c.width / 2, y: c.y + c.height / 2 }; }) };
};
const near = (v, at, far) => Math.hypot(v.x - at.x, v.y - at.y, v.z - at.z) <= far, xyz = (at) => (Array.isArray(at) ? { x: at[0], y: at[1], z: at[2] } : at);

let its = null; const opened = () => { if (!its) throw new Error('no page is open yet: begin the first part with await w.open()'); return its; };
const w = {
  /** Playwright's page, and the player who sees only the screen: see, fight, walk, free, tap, hold, turn */ get p() { return opened().p; }, get e() { return opened().e; },
  NORTH: Math.PI, SOUTH: 0, EAST: Math.PI / 2, WEST: -Math.PI / 2,
  say, check, wait,
  /** the modules of `brings`: the address each has in the page */ brings: BRINGS,
  /** s that this part still has */ left: () => (ends - Date.now()) / 1000,
  /** where he is and how: { ready, x, y, z, st, use, level, coins, xp, hp, men, beat, phase } */
  is: async (den) => (await page?.evaluate(IS, den).catch(() => null)) ?? {},
  text: (v) => (v.x === undefined ? `no hero. The page says: ${v.says}` : `${v.x.toFixed(1)}, ${v.z.toFixed(1)}, y ${v.y.toFixed(2)} ${v.st}, level ${v.level}, coins ${v.coins}, hp ${v.hp}, men ${v.men}${v.after ? `, ${v.after} after him` : ''}${v.use ? ` [${v.use}]` : ''}`),
  /** what stands on the screen, in words */ words: async (most = 700) => (await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))).slice(0, most),
  /** waits until `yes(await w.is(den))`, at most so many seconds; gives back how he is then */
  until: async (yes, secs = 10, den = undefined) => { const end = Date.now() + secs * 1000; let v = await w.is(den); while (!(await yes(v)) && Date.now() < end) { await wait(120); v = await w.is(den); } return v; },
  key: (code, ms = 70) => w.p.keyboard.press(code, { delay: ms }),
  /** presses a button by its words, with the mouse; false if there is none */
  press: async (text) => { const at = await page.evaluate((t) => { const b = [...document.querySelectorAll('button, [role=button]')].find((q) => q.getBoundingClientRect().width && q.textContent.trim().startsWith(t)), c = b?.getBoundingClientRect(); return c ? [c.x + c.width / 2, c.y + c.height / 2] : null; }, text); if (at) await w.tap(...at); return !!at; },
  /** a click there, or with `touch` a finger */ tap: async (x, y, ms = 60) => { if (!walk.touch) { await w.p.mouse.click(x, y, { delay: ms }); return; } await w.finger.down(9, x, y); await wait(ms); await w.finger.up(9); },
  /** fingers, each with a number of its own: the left one on the stick, down(1, x, y), move(1, x, y), up(1), and another one on a button */
  finger: { down: async (id, x, y) => { fingers.set(id, [x, y]); await touches('touchStart', id, [x, y]); }, move: async (id, x, y) => { fingers.set(id, [x, y]); await touches('touchMove', id, [x, y]); }, up: async (id) => { const at = fingers.get(id); if (fingers.delete(id)) await touches('touchEnd', id, at); } },
  /** the thumb button for that ('jump', 'attack' ...), pressed; false if it isn't shown */
  thumb: async (does, ms = 80) => { const at = await page.evaluate((a) => { const c = document.querySelector(`#touch .button.${a}`)?.getBoundingClientRect(); return c?.width ? [c.x + c.width / 2, c.y + c.height / 2] : null; }, does); if (at) await w.tap(...at, ms); return !!at; },
  /** puts him there, looking that way (radians: w.NORTH ...) */
  /* (first the floors and what stands on them, as on a journey: far from where he was he once fell through a market whose floor hadn't come yet) */
  put: async (at, facing = 0, ms = 800) => { await page.evaluate(async (to) => { const c = window.__city, h = window.one.game.hero.pos; if (c?.ground?.round && c.dress?.round && Math.hypot(to.x - h.x, to.y - h.y, to.z - h.z) > 12) await Promise.race([Promise.all([c.dress.round(to), c.ground.round(to)]).then(() => c.ground.round(to)).catch(() => {}), new Promise((r) => setTimeout(r, 15_000))]); }, xyz(at)); await page.evaluate(([to, f]) => { window.one.game.put({ at: to, facing: f }); window.one.game.cam.yaw = f + Math.PI; }, [xyz(at), facing]); await wait(ms); },
  /** opens the page and presses the save's row at the title, until he stands there. The next time it opens another page with the save as it is then, as '?m=9&at=cup': so
   *  each part of a mission can begin at its beat, and still has what the parts before have saved */
  open: async (query = walk.url ?? '?city=city', secs = 90) => {
    if (ctx) { await page.evaluate(() => { dispatchEvent(new Event('pagehide')); }).catch(() => {}); await rest(300); kept = await ctx.storageState(); await ctx.close(); } ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1, hasTouch: !!walk.touch, isMobile: !!walk.touch, storageState: kept }); after = null; await ctx.addInitScript(NO_PICTURE); if (walk.first) await ctx.addInitScript(walk.first); if (!REAL) await ctx.addInitScript(HELD); await ctx.addInitScript(lately, { says: SAYS, most: 12 }); if (HEARS) await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); }); page = await ctx.newPage(); if (HEARS) page.on('response', hears); its = { p: REAL ? page : held(page) }; its.e = eyes(its.p, say, HANDS[walk.hand]);
    const wrong = (t) => { const one = String(t).split('\n').slice(0, 3).join(' | ').replaceAll(`${ORIGIN}/`, '').slice(0, 1100); if (!errors.has(one)) { errors.add(one); say('   error in the page:', one); } };
    const refused = new Map(); page.on('pageerror', (e) => wrong(e.stack ?? e)); page.on('console', (m) => { const t = m.text(); if (t.startsWith(SAYS) || /* (a man sent for a fight found no way to him: src/foes/reach.ts) */ t.startsWith('OUT OF REACH')) say(`   ${t}`); }); page.on('response', (r) => { /* (a server that was busy for a moment, and gave it out when it was asked again) */ if (r.status() < 400) { const was = `503 for ${r.url()}`.replaceAll(`${ORIGIN}/`, '').slice(0, 500); if (errors.delete(was)) say('   it came at the next asking:', r.url().split('/').at(-1), `(refused ${refused.get(r.url()) ?? '?'} times)`); } if (r.status() >= 500) { /* (each refusal, and who gave it) */ const h = r.headers(), n = (refused.get(r.url()) ?? 0) + 1; refused.set(r.url(), n); say(`   refused, ${r.status()}, time ${n}: ${r.url().split('/').at(-1)}, by ${h.server ?? 'nobody named'}, ${h['x-served-by'] ?? h.via ?? 'no cache named'}`); } if (r.status() >= 400 && !r.url().endsWith('/favicon.ico') && !after?.gone.has(r.url())) wrong(`${r.status()} for ${r.url()}`); }); page.on('console', (m) => { if (after?.old && /dynamically imported module|importing a module|unable to preload/i.test(m.text())) { say('   the page says:', m.text().split('\n')[0].slice(0, 300)); return; } if (m.type() === 'error' && !m.text().startsWith('Failed to load resource') || /^(the city goes on without|no city behind this place)/.test(m.text())) wrong(m.text()); });
    const cd = devtools = await ctx.newCDPSession(page); fingers.clear(); await cd.send('Emulation.setFocusEmulationEnabled', { enabled: true }); const from = clock();
    await page.goto(`${ORIGIN}/${query}${HEARS || query.includes('mute') ? '' : `${query.includes('?') ? '&' : '?'}mute=1`}`); /* (a lost graphics card, say: the game loads its page again by itself, and no walk said so) */ page.on('load', () => say('   THE PAGE BEGAN AFRESH, by itself or after a publish')); let pressed = -1e9;
    const v = await w.until(async (q) => { const it = q.title?.find((r) => row && r.text.startsWith(row)) ?? q.title?.[0]; if (it && Date.now() - pressed > 2500) { pressed = Date.now(); say(`the title: ${q.title.map((r) => r.text).join(' | ')}. He presses "${it.text}"`); await w.tap(it.x, it.y); } if (walk.touch) await w.press('Play anyway'); /* (a talk hides the HUD, and he may answer at once: before Madam Rain in mission 4 the walk waited 95 s for it) */ return q.ready && !q.title.length && (q.city || q.talks || !/[?&]city=/.test(query)); }, secs);
    if (PUBLIC) say('   the public game, version', await page.evaluate(() => performance.getEntriesByType('resource').map((r) => /assets\/(one-[\w-]+)\.js/.exec(r.name)?.[1]).find(Boolean) ?? 'unknown').catch(() => 'unknown'), 'at', new Date(clock()).toISOString().slice(0, 16));
    say('the page stands,', w.text(v), `(${((clock() - from) / 1000).toFixed(0)} s by the wall clock)`); return check('the page opens', v.ready, v.ready ? '' : `its last word: ${v.says}`);
  },
  /** From now on another version is public, as after a publish: the start page names its script by another name, and the files whose names match `lost` and that this page
   *  has not fetched yet are gone (404), until the page opens again; then the new version is the game. Gives back { times: so often it has opened again, gone: the addresses that were not there } */
  newer: async (lost = /^look-.*\.js$/) => {
    const has = new Set(await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name))), it = after = { old: true, times: 0, gone: new Set() }; let was = '', is = '';
    await ctx.route('**/*', async (way) => {
      const ask = way.request(), url = ask.url(), name = new URL(url).pathname.split('/').pop(), start = new URL(url).pathname === '/'; if (!url.startsWith(ORIGIN)) return way.continue();
      if (start && ask.isNavigationRequest()) { it.old = false; it.times++; } else if (it.old && lost.test(name) && !has.has(url)) { it.gone.add(url); return way.fulfill({ status: 404, body: '' }); }
      if (!start && (it.old || !name.endsWith('.js'))) return way.continue();
      if (is && name === is) { const r = await fetch(url.replace(is, was)); return way.fulfill({ status: 200, contentType: 'text/javascript', body: (await r.text()).replaceAll(was, is) }); }
      const answer = await way.fetch(), text = await answer.text(); if (start && !was) { was = /assets\/(one-[\w-]+\.js)/.exec(text)?.[1] ?? ''; if (!was) throw new Error('the start page names no script one-….js'); is = 'one-ANEWER01.js'; }
      return way.fulfill({ response: answer, body: was ? text.replaceAll(was, is) : text });
    });
    return it;
  },
  /** he travels to that stop by the map: 'kite-roofs/stop' */
  arrives: async (stop, secs = 60) => {
    if (!page) await w.open(); const at = await page.evaluate((id) => { const o = window.one, to = o.mmo.city?.stops.find((s) => s.id === id || s.id.endsWith(id)); if (!to) return null; o.mmo.city.go(to.id); return true; }, stop); if (!check(`there is a stop ${stop}`, at)) return false;
    const spot = () => page.evaluate((id) => { const m = window.one?.game?.marks?.[id]?.at; return m ? { x: m.x, y: m.y, z: m.z } : null; }, stop).catch(() => null); let to = null, asked = Date.now(); const v = await w.until(async (q) => { to = q.ready ? await spot() : null; if (to && near(q, to, 5)) return true;
      /* (nobody travels while somebody is after him: then he asks again, as a player does) */ if (q.ready && Date.now() - asked > 4000) { asked = Date.now(); await page.evaluate((id) => { const { mmo } = window.one, s = mmo.city?.stops.find((x) => x.id === id || x.id.endsWith(id)); if (s && !s.here) mmo.city.go(s.id); }, stop).catch(() => {}); } return false; }, secs); return check('he comes by the travel stop', !!to && near(v, to, 5), w.text(v));
  },
  /** at a counter there is something to do; he does it, and the log has what it says */
  counter: async (at, facing, what = 'counter') => { await w.put(at, facing, 1000); const v = await w.until((q) => q.use, 5); if (!check(`there is something to do at the ${what}`, !!v.use, w.text(v))) return false; await w.key('KeyE'); await wait(1500); say('   it says:', await w.words()); await w.key('Escape'); await wait(600); return true; },
  /** a gang, beaten by the player who sees only the screen, and its contract, paid. `men`: so many should stand there */
  gang: async (den, at, facing, { men = 0, pays = true, most = 70 } = {}) => {
    /* (contracts paid so far, out of his save: the men alone give coins and experience too) */ const paid = () => page.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0).catch(() => 0);
    await w.put(at, facing); const had = await paid(), start = await w.until((q) => q.men >= Math.max(1, men), 12, den); if (!check(`the gang stands there${men ? `, ${men} men` : ''}`, men ? start.men === men : start.men > 0, w.text(start))) return false;
    const next = () => page.evaluate((id) => { const h = window.one.game.hero.pos, d = (m) => Math.hypot(m.pos.x - h.x, m.pos.z - h.z), m = window.one.game.fight.dens.of(id).filter((q) => q.alive && !q.yielded).sort((a, b) => d(a) - d(b))[0]; return m && { x: m.pos.x, z: m.pos.z, awake: m.awake, d: d(m) }; }, den);
    let felled = false; for (let i = 0; i < 9 && !felled; i++) { const m = await next(); if (!m) break; if (!m.awake || m.d > 6) await w.e.walk(m.x, m.z, 1.8, 6, { until: async () => (await w.e.see())?.men.length > 0 }); const r = await w.e.fight(most); felled = r.down; say('   a fight', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, answers: r.answers, low: r.low, max: r.max, by: r.by })); if (!r.won) say('   he stands at', w.text(await w.is(den)), 'and they at', JSON.stringify(await page.evaluate((id) => window.one.game.fight.dens.of(id).filter((q) => q.alive).map((q) => [q.name, q.st, q.awake, Math.round(q.hp), ...[q.pos.x, q.pos.y, q.pos.z].map((n) => +n.toFixed(1))]), den))); if (!r.won && !r.down && !r.blows && r.secs > 9) { /* (he ran at one behind a fence and struck nobody: a player goes back into the open) */ const [x, , z] = Array.isArray(at) ? at : [at.x, 0, at.z]; await w.e.walk(x, z, 1.5, 6); } }
    let v = await w.is(den); check('he beats them all', !v.men && !felled, w.text(v)); if (!pays) return !v.men && !felled;
    v = await w.until((q) => q.coins > start.coins, 8, den); await wait(1500); v = await w.is(den); say('   it says:', await w.words()); const works = (await paid()) - had; if (works < 1) say('   NO CONTRACT WAS PAID: this is only what the men had on them'); return check(works > 0 ? 'the contract is paid' : 'the men gave something', v.coins > start.coins && (v.xp > start.xp || v.level > start.level), `${start.coins} to ${v.coins} coins, xp ${start.xp} to ${v.xp}, level ${start.level} to ${v.level}`);
  },
  /** the page is closed where he is, and opened again out of its own save. `at`: where he should stand then, if that is another place */
  again: async (what = 'there', at = null) => {
    const was = await w.is(), to = at ? xyz(at) : was; row = 'Continue'; if (!(await w.open())) return false;
    let v = {}, low = Infinity, far = 0; for (let i = 0; i < 40; i++) { v = await w.is(); if (v.x !== undefined) { low = Math.min(low, v.y); far = Math.max(far, Math.hypot(v.x - to.x, v.y - to.y, v.z - to.z)); } await wait(80); }
    const stands = check(`${what}: he stands where he ${at ? 'should' : 'was'}`, far < 1.5 && v.hp > 0, `was ${w.text(was)}; is ${w.text(v)}; lowest ${low.toFixed(2)}, farthest ${far.toFixed(2)} m from there`); return check(`${what}: level, coins and experience are his`, v.level === was.level && v.coins === was.coins && v.xp === was.xp, `${was.level} ${was.coins} ${was.xp}, now ${v.level} ${v.coins} ${v.xp}`) && stands;
  },
  /** a hidden thing: it can be taken, and gives something */
  find: async (at, facing, what = 'find') => { const was = await w.is(); await w.put(at, facing, 1000); let v = await w.until((q) => q.use, 4); if (!check(`the ${what} can be opened`, !!v.use, w.text(v))) return false; await w.key('KeyE'); v = await w.until((q) => q.coins > was.coins || q.xp > was.xp || q.level > was.level, 6); return check(`the ${what} gives something`, v.coins > was.coins || v.xp > was.xp || v.level > was.level, `${was.coins} to ${v.coins} coins, xp ${was.xp} to ${v.xp}`); },
  /** he sprints and leaps twice over an edge, and comes down on something higher than `low`, alive */
  /** MB the page holds now, with what is not yet thrown away: for a look on the way, how it grows. null where it isn't to be had */
  holds: async () => { try { const h = await Promise.race([devtools.send('Runtime.getHeapUsage'), rest(3000)]); return h ? Math.round((h.usedSize + (h.backingStorageSize ?? 0)) / 1e6) : null; } catch { return null; } },
  leaps: async (what, at, facing, low) => {
    await w.put(at, facing, 500); await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await wait(140); await w.key('Space', 60); await wait(350); await w.key('Space', 60); let deep = Infinity; for (let i = 0; i < 16; i++) { await wait(90); deep = Math.min(deep, (await w.is()).y ?? Infinity); }
    await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft'); await wait(700); const v = await w.is(); return check(`two leaps over ${what} end on something`, deep > low && v.hp > 0, `${w.text(v)}, lowest ${deep.toFixed(1)}`);
  },
};

/** What the page may hold in MB, and how many may listen to its fight. All 26 stops one after the other: 1,170 to 2,115 MB, and about 30 listeners (23 December 2026). A walk through six districts
 *  held 2.2 GB and lost its page, because whoever had gone was still held */
const HOLDS = 2200, EARS = 80;
const weighs = async () => {
  if (!page || page.isClosed()) return; let v = null; try { await Promise.race([devtools.send('HeapProfiler.collectGarbage'), rest(15_000)]); const h = await devtools.send('Runtime.getHeapUsage'); v = { mb: Math.round((h.usedSize + (h.backingStorageSize ?? 0)) / 1e6), ears: await Promise.race([page.evaluate(() => window.one?.game?.fight?.heard ?? 0), rest(15_000).then(() => 0)]) }; } catch (e) { say('   (what the page holds is not to be had:', `${String(e).split('\n')[0].slice(0, 120)})`); return; }
  say(`   the page holds ${v.mb} MB, and ${v.ears} listen to its fight`); if (v.mb > HOLDS) check(`the page holds no more than ${HOLDS} MB`, false, `${v.mb} after ${part}`); if (v.ears > EARS) check(`no more than ${EARS} listen to the fight`, false, `${v.ears} after ${part}`);
};

process.on('unhandledRejection', (e) => say('   (', String(e).slice(0, 200), ')'));
const asked = only?.split(',').filter(Boolean), strange = asked?.filter((a) => !PARTS.some(([is]) => is === a)) ?? [];
console.log(`WALK ${name}${asked?.length ? `, only ${asked.join(', ')}` : ''}, ${REAL ? 'in real time' : 'its time held at 60 pictures a second'}`); if (strange.length) check(`there is a part ${strange.join(', ')}`, false, `there are ${PARTS.map(([is]) => is).join(', ')}`);
/** s by the wall clock in which a part asks for no picture at all: then it goes round in a circle or waits for something that never comes, and no limit that counts by the page's time will ever speak
 *  (mission 3 of the long run, 24 December 2026: 44 minutes without a word) */
const SILENT = +(process.env.SILENT ?? 300); { let had = -1, since = performance.now(); const looks = setInterval(() => {
  if (made !== had || ends === Infinity || REAL) { had = made; since = performance.now(); return; } if (performance.now() - since < SILENT * 1000) return;
  clearInterval(looks); say(`NOT THE WALK STANDS STILL: ${part} has asked for no picture for ${SILENT} s by the wall clock. It goes round in a circle, or a question to the page has no answer`); console.log(`NOT RIGHT: ${bad + 1}, and the walk ends here`); process.exit(1);
}, 1000); looks.unref?.(); }
for (const [i, [is, secs, run]] of PARTS.entries()) {
  if (asked?.length && i && !asked.includes(is)) continue; const from = Date.now(), wall = clock(), pictures = made, busy = spent, before = bad; part = is; ends = from + secs * 1000; say(`-- ${is}`);
  try { await run(w); } catch (e) { if (!(e instanceof Still)) check(is, false, e instanceof Late ? `its ${secs} s are over` : String(e.stack ?? e).split('\n').slice(0, 3).join(' | ').slice(0, 400)); }
  ends = Infinity; for (const id of [...fingers.keys()]) await w.finger.up(id).catch(() => {}); await its?.e.free().catch(() => {}); for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space']) await page?.keyboard.up(k).catch(() => {}); await weighs();
  say(`   ${part}: ${bad === before ? 'held' : 'DID NOT HOLD'}, ${((Date.now() - from) / 1000).toFixed(0)} s, by the wall clock ${((clock() - wall) / 1000).toFixed(0)} s${REAL || spent === busy ? '' : `, ${(1000 * (made - pictures) / (spent - busy)).toFixed(0)} pictures a second`}`);
  if (stands) { say('   the walk ends here: the parts after this one were not played'); break; }
}
check('no error in the page', !errors.size, errors.size ? `${errors.size}: ${[...errors].join(' || ').slice(0, 1200)}` : '');
if (HEARS) { console.log(`HEARS ${heard.size} sounds, ${([...heard.values()].reduce((a, b) => a + b, 0) / 1e6).toFixed(2)} MB`); for (const [name, size] of heard) console.log(`HEARS ${size} ${name}`); }
const secs = (clock() - T0) / 1000; for (const line of fails) console.log(`${process.env.CI ? '::error::' : ''}${line.slice(0, 400)}`);
console.log(`${bad ? `NOT RIGHT: ${bad}` : 'ALL RIGHT'} (${gone ? `${(gone / 1000).toFixed(0)} s of the page's time in ` : ''}${secs.toFixed(0)} s)`);
await browser.close().catch(() => {}); server?.close(); process.exit(bad ? 1 : 0);
