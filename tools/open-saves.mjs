// Opens the built game as players who come back: with each save of tools/saves/ it presses the title's first row, and asks whether the city
// comes, whether he stands where he stood, and whether every part of the city works. The publish job runs this before anything goes out.
// (22 December 2026: twice a change of the opening was tried only as a new player, and whoever had a save got a black screen, or no bosses.)
//
//   node tools/open-saves.mjs site                    every save, from the folder that is published
//   node tools/open-saves.mjs site night-market       only that one
//                                                    (pages.yml names them, so many for each machine: a new save has to be put in there)
//   node tools/open-saves.mjs https://raynos.github.io/nine-dragon-clean-room/       the public game
//
// It is over when the city is made and its parts have begun. Nothing is drawn (NO_PICTURE): without a graphics chip one picture of the city takes
// minutes. So how it looks, whether he can walk, and phones are not seen here. A save: `what` it is, the `row` he presses, and all that the browser `kept`.
// One of them, with `everywhere`, also has the city's parts begin in every open district.
// SHADERS=1 has every shader really made, and `missing` ones are a fault. With it he also makes the save's `journeys`, from one travel stop to the next. `like`: all else is as in that save. REFUSE=once or always tries that check itself.
// SPOIL=kite-roofs gives that district's finds a wrong colour, to try the check itself.
// LOST=2 refuses each district's script twice on that journey: do they stand there in the end?
// PROFILE=1 says where each opening's time goes: the page's steps, and the functions that took longest.
// It needs Chrome, and nothing else (CHROME=/path/to/chrome). ANGLE=metal uses a Mac's graphics chip.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NO_PICTURE, WEBGPU, serve } from './built-page.mjs';

const PATIENCE = Number(process.env.PATIENCE ?? 120_000), TABS = Number(process.env.TABS ?? 3);
/** m, along the ground and up: he comes in at the nearest good place to stand */ const FAR = 40, HIGH = 10;
/** SHADERS=1: with WebGPU, worked out by the processor. Every shader is really made, and still nothing is drawn. Then the page can count those that were refused */
const SHADERS = !!process.env.SHADERS, CHIP = SHADERS ? WEBGPU : [];
const rest = (ms) => new Promise((done) => setTimeout(done, ms));

const SAVES = join(import.meta.dirname, 'saves'), [where, ...only] = process.argv.slice(2);
if (!where) { console.error('usage: node tools/open-saves.mjs <folder or address> [save ...]'); process.exit(2); }
const saves = (only.length ? only : readdirSync(SAVES).filter((file) => file.endsWith('.json')).map((file) => file.slice(0, -5))).map((name) => { const read = (n) => JSON.parse(readFileSync(join(SAVES, `${n}.json`), 'utf8')), own = read(name); return { name, ...(own.like ? { ...read(own.like), journeys: undefined } : {}), ...own }; });

/** LOST=2: on his journey the server refuses the script of each district so many times (src/zone/city/again.ts has to ask again) */
const LOST = Number(process.env.LOST ?? 0), lost = { on: false, times: new Map() }, refuses = (name) => { if (!lost.on || !/^look-.*\.js$/.test(name)) return false; const n = (lost.times.get(name) ?? 0) + 1; lost.times.set(name, n); return n <= LOST; };
async function launch() {
  const chrome = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((path) => path && existsSync(path));
  if (!chrome) throw new Error('No Chrome on this machine. Say where it is with CHROME=...');
  const profile = mkdtempSync(join(tmpdir(), 'open-saves-')), child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', '--use-mock-keychain',
    '--password-store=basic', '--window-size=480,270', '--disable-gpu-rasterization', '--disable-accelerated-2d-canvas', `--use-angle=${process.env.ANGLE ?? 'swiftshader'}`, '--enable-unsafe-swiftshader', ...CHIP, '--disable-dev-shm-usage', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  // (if this tool is killed, its Chrome goes too)
  const guard = spawn('/bin/sh', ['-c', 'while kill -0 $1 2>/dev/null; do sleep 2; done; kill $2; sleep 2; rm -rf "$3"', 'guard', process.pid, child.pid, profile], { detached: true, stdio: 'ignore' }); guard.unref();
  const address = await new Promise((done, fail) => { let said = ''; child.stderr.on('data', (data) => { said += data; const at = said.match(/listening on (ws:\S+)/); if (at) done(at[1]); }); child.on('close', () => fail(new Error(`Chrome did not start.\n${said.slice(-800)}`))); });
  const line = new WebSocket(address), waiting = new Map(), listeners = new Set(); let next = 0;
  await new Promise((done, fail) => { line.onopen = done; line.onerror = fail; });
  line.onmessage = ({ data }) => { const m = JSON.parse(data); if (!m.id) { for (const listener of listeners) listener(m); return; } const { done, fail } = waiting.get(m.id); waiting.delete(m.id); if (m.error) fail(new Error(m.error.message)); else done(m.result); };
  return { listeners, send: (method, params = {}, sessionId = undefined) => new Promise((done, fail) => { waiting.set(++next, { done, fail }); line.send(JSON.stringify({ id: next, method, params, sessionId })); }),
    close: async () => { const gone = new Promise((done) => child.on('close', done)); guard.kill(); child.kill(); await gone; rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } };
}

/** Runs in the page, again and again: presses his row as soon as it stands there, and says how far the city is */
const look = (row) => {
  if (!document.body) return {};
  const one = window.one, pos = one?.game?.hero?.pos, rows = [...document.querySelectorAll('button')], mine = document.body.classList.contains('titled') && rows.find((b) => b.textContent.trim().startsWith(row));
  if (mine) mine.click();
  return { pressed: !!mine, title: document.body.classList.contains('titled') ? rows.map((b) => b.textContent.trim()).join(' | ') : '', says: document.getElementById('wait')?.textContent ?? '', step: document.documentElement.dataset.step ?? '',
    town: !!one?.town, pos: pos && { x: pos.x, y: pos.y, z: pos.z } };
};
/** Runs in the page: the first ticks of the city, until every part of the district he is in has begun. The page itself waits for its shaders with them.
 *  And a district's places have to be there by name: most parts (bosses, shops, camps) say nothing when theirs is missing, they just don't come */
const begins = async () => {
  const { town, game, screen } = window.one, city = window.__city, here = city?.dress.zoneAt(game.hero.pos) ?? null, marks = { ...game.marks }, wrong = [];
  for (const { card } of city?.dress.all.values() ?? []) if (card?.open) {
    const gone = Object.keys(card.spots).filter((k) => !marks[`${card.id}/${k}`]); if (gone.length) wrong.push(`${card.name}: the game does not know ${gone.length} of its places, such as ${gone.slice(0, 3).join(', ')}`);
  }
  await screen.renderer.setAnimationLoop(null); if (here) town.enters(here);
  const own = town.parts?.filter((p) => !p.places || p.places.includes(here?.id)).length ?? 0, begun = () => town.all?.filter((x) => x.of).length ?? 0, from = performance.now();
  do { town.tick(1 / 60); await new Promise((r) => setTimeout(r, 50)); } while (here && begun() < own && performance.now() - from < 20000);
  await new Promise((r) => setTimeout(r, 300)); town.tick(1 / 60);
  // (as many finds and viewpoints as his district names, or more: some have only the one or the other)
  const { area } = window.one.mmo, found = area?.id === here?.id ? area.found.map((f) => f.of) : []; if (here?.finds) { const { views, hidden } = here.finds; if (!(found[0] >= views.length && found[1] >= hidden.length)) wrong.push(`${here.name} (${here.id}): it names ${views.length} viewpoints and ${hidden.length} finds, and ${found.length ? `${found.join(' and ')} are there` : 'nothing of them is there'}`); }
  return { wrong, zone: here ? `${here.id}, ${begun()} of ${own} parts, ${found.join(' views and ')} finds` : '' };
};
/** Runs in the page, for a save with `everywhere`: the parts of the city begin for each open district in turn, as when he walks into it. What breaks there is said with its name.
 *  (23 December 2026: one wrong colour in the Drowned Market's finds, and explore was out in that district, which was still shut: no save stands there, and nobody asked) */
const everywhere = async (id, spoil) => {
  const { town, game, mmo } = window.one, { dress } = window.__city, wrong = [], card = dress.cards.find((c) => c.id === id), at = `${card.name} (${id})`, was = { warn: console.warn, error: console.error }; let went = `${id} has no ground`;
  console.warn = console.error = (...all) => { if (all.some((x) => x instanceof Error) || /goes on without/.test(all[0])) wrong.push(`${at}: ${all.map((x) => (x instanceof Error ? `${x.name}: ${x.message}` : String(x))).join(' ')}`); };
  try {
    const from = performance.now(), had = dress.all.has(card.id); await dress.coming.get(card.id); if (!dress.all.has(card.id)) await dress.comes(card, false);
    const is = dress.all.get(id), zone = is?.looks?.zone; if (typeof is === 'string') wrong.push(`${at}: it does not stand, but ${is}`);
    if (zone) {
      if (spoil) zone.finds = { ...zone.finds, hidden: zone.finds.hidden.map((h) => ({ ...h, look: 'bundle', paint: 'no such colour' })) };
      const own = town.parts.filter((p) => !p.places || p.places.includes(zone.id)).length, begun = () => town.all.filter((x) => x.of?.id === zone.id).length, start = performance.now(); /* (counted anew, below) */ mmo.areas = mmo.areas.filter((a) => a.id !== zone.id); town.enters(zone);
      do { town.tick(1 / 60); await new Promise((r) => setTimeout(r, 10)); } while (begun() < own && performance.now() - start < 15000);
      await new Promise((r) => setTimeout(r, 100)); town.tick(1 / 60); if (begun() < own) wrong.push(`${at}: only ${begun()} of its ${own} parts began in 15 s`);
      /* (from the list of all places: the round map keeps the name of the district he stands in) */ const found = mmo.areas.find((a) => a.id === zone.id)?.found.map((f) => f.of) ?? []; if (zone.finds && !(found[0] >= zone.finds.views.length && found[1] >= zone.finds.hidden.length)) wrong.push(`${at}: it names ${zone.finds.views.length} viewpoints and ${zone.finds.hidden.length} finds, and ${found.length ? `${found.join(' and ')} are there` : 'nothing of them is there'}`); went = `${id} ${found.join('+') || 'no finds'}, ${((performance.now() - from) / 1000).toFixed(1)} s`;
    }
    town.enters(null); town.tick(1 / 60); if (!had && typeof is === 'object') dress.goes(is);
  } finally { Object.assign(console, was); }
  return { wrong, went };
};
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) <= FAR && Math.abs(a.y - b.y) <= HIGH, said = (p) => `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`;

/** the 25 functions that took longest by themselves, s */
function longest({ nodes, samples, timeDeltas }) {
  const by = new Map(nodes.map((n) => [n.id, `${n.callFrame.functionName || '?'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}:${n.callFrame.columnNumber + 1}`])), took = new Map();
  samples.forEach((id, i) => took.set(by.get(id), (took.get(by.get(id)) ?? 0) + timeDeltas[i] / 1e6));
  for (const [name, secs] of [...took].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`      ${secs.toFixed(1)} s  ${name}`);
}

async function open({ send, listeners }, address, { name: save, row, kept, journeys = [], everywhere: all }) {
  // (its shaders are read before the city's parts are begun by hand: a refused one is made again when it would be drawn next)
  // (a context of its own: a browser where nobody else has been)
  const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const tab = (method, params) => { let bell; return Promise.race([send(method, params, sessionId), new Promise((_, fail) => { bell = setTimeout(() => fail(new Error(`the page is stuck: no answer to ${method} in 60 s`)), 60_000); })]).finally(() => clearTimeout(bell)); };
  const run = async (code, ...given) => { const { result, exceptionDetails } = await tab('Runtime.evaluate', { expression: `(${code})(${given.map((x) => JSON.stringify(x)).join()})`, returnByValue: true, awaitPromise: true }); if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text); return result.value; };
  const wrong = [], started = Date.now(), listen = ({ method, params, sessionId: from }) => {
    if (from !== sessionId) return;
    if (method === 'Runtime.exceptionThrown') wrong.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled') { const words = params.args.map((arg) => arg.value ?? arg.description).join(' '); /* (what the chip refuses is asked for once more: only what is missing in the end is wrong, and that is counted) */ if (SHADERS && /pipeline creation failed/.test(words)) { console.log(`    ${save}, refused: ${words.split('\n')[0].slice(0, 400)}`); return; } if (lost.on && /look-\S+\.js/.test(words)) { console.log(`    ${save}, ${((Date.now() - started) / 1000).toFixed(0)} s: ${words.split('\n')[0].slice(0, 200)}`); return; } /* (an error that the page has caught, says as a warning and goes on without is one too) */ if (params.type === 'error' || /^the city goes on without/.test(words) || params.args.some((arg) => arg.subtype === 'error')) wrong.push(words); }
  };
  listeners.add(listen); let now = {}, step = '', pressed = false, zone = '', opened = 0;
  try {
    for (const domain of ['Page', 'Runtime']) await tab(`${domain}.enable`);
    await tab('Emulation.setFocusEmulationEnabled', { enabled: true });
    // (once: what the page itself writes stays)
    const store = Object.fromEntries(Object.entries(kept).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
    await tab('Page.addScriptToEvaluateOnNewDocument', { source: `(${NO_PICTURE})(${JSON.stringify(process.env.REFUSE ?? '')}); if (location.protocol !== 'about:' && !sessionStorage.getItem('open-saves')) { sessionStorage.setItem('open-saves', '1'); for (const [k, v] of Object.entries(${JSON.stringify(store)})) localStorage.setItem(k, v); }` });
    if (process.env.PROFILE) { await tab('Profiler.enable'); await tab('Profiler.setSamplingInterval', { interval: 1000 }); await tab('Profiler.start'); }
    await tab('Page.navigate', { url: address });
    while (!wrong.length && Date.now() - started < PATIENCE) {
      await rest(300); now = await run(look, row).catch((error) => (/context|navigat/i.test(error.message) ? {} : Promise.reject(error)));
      if (process.env.PROFILE && now.step !== step) console.log(`    ${save} ${((Date.now() - started) / 1000).toFixed(1)} s: ${step = now.step}`);
      pressed ||= !!now.pressed; if (now.town && pressed) break;
      if (/does not load|could not start/.test(now.says)) wrong.push(`the page says: ${now.says}`);
    }
    if (!wrong.length && !(now.town && pressed)) wrong.push(`${pressed ? 'the city is not there' : `no row "${row}" to press`} after ${PATIENCE / 1000} s. Its last step: ${now.step}. It says: ${now.says} ${now.title ?? ''}`);
    if (!wrong.length) {
      opened = Date.now(); if (SHADERS) await shaded(run, `${save}, opened`, wrong); if (SHADERS) for (const [i, to] of journeys.entries()) if (!wrong.length) await goesTo(run, to, wrong, i < journeys.length - 1); const stood = kept['test-one.stood'];
      if (stood?.place === 'city' && kept['test-one.stay'] === 'city' && !near(now.pos, stood.at)) wrong.push(`he stood at ${said(stood.at)}, and comes back at ${said(now.pos)}`);
      if (await run(() => !window.one?.game)) return { wrong, pos: now.pos, seconds: (opened - started) / 1000 };
      const parts = await run(begins); ({ zone } = parts); wrong.push(...parts.wrong);
      if (all) { const went = []; for (const id of await run(() => window.__city.dress.cards.filter((c) => c.open).map((c) => c.id))) { const one = await run(everywhere, id, process.env.SPOIL === id); wrong.push(...one.wrong); went.push(one.went); } console.log(`    ${save}, in every open district, views+finds: ${went.join('; ')}`); }
    }
    if (process.env.PROFILE) console.log(`    ${save}, what took longest:`), longest((await tab('Profiler.stop')).profile);
  } catch (error) { wrong.push(error.message); } finally { listeners.delete(listen); await send('Target.closeTarget', { targetId }); await send('Target.disposeBrowserContext', { browserContextId }).catch(() => {}); }
  return { wrong, zone, pos: now.pos, seconds: ((opened || Date.now()) - started) / 1000 };
}

/** Runs in the page: its shaders */
const shades = () => { const { screen: { shaders: s, renderer, pictures: draws } } = window.one; return { gpu: !!renderer.backend.isWebGPUBackend, asked: s.asked, here: s.here, failed: [...s.failed], missing: s.missing, draws, things: renderer._objects?._renderObjects?.size ?? 0 }; };
/** 5 s after a place has opened, and ten pictures: what is still missing then stays away */
async function shaded(run, where, wrong) {
  const t0 = Date.now(), from = await run(shades); if (process.env.PROFILE) console.log(`    ${where}: first answer after ${Date.now() - t0} ms`); let now = from; do { await rest(500); now = await run(shades); } while ((Date.now() - t0 < 5000 || now.draws < from.draws + 10 || now.missing) && Date.now() - t0 < 60_000);
  console.log(`    ${where}: ${now.gpu ? 'WebGPU' : 'NOT WebGPU'}, ${now.here} of ${now.asked} shaders made, ${now.draws - from.draws} pictures in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${now.things} things to draw, ${now.missing} missing, ${now.failed.length} refused${now.failed.length ? `: ${[...new Set(now.failed)].join(', ')}` : ''}`);
  // (23 December 2026: at the third journey between two places every picture broke off in the middle, and each one left 1,300 things to draw behind)
  if (now.draws < from.draws + 10) wrong.push(`${where}: only ${now.draws - from.draws} pictures in 60 s`); if (now.things > 5000) wrong.push(`${where}: ${now.things} things to draw, and there should be some hundreds`);
  if (!now.gpu) wrong.push('this Chrome has no WebGPU, so no shader was tried'); if (now.missing) wrong.push(`${where}: ${now.missing} shaders are missing. Refused: ${[...new Set(now.failed)].join(', ')}`);
}

/** Runs in the page: he travels to that stop by the map, as the map itself has it done. Says what is wrong */
const travels = (to) => { const { one } = window, { city } = one.mmo, stop = city?.stops.find((x) => x.id.endsWith(to)); if (!stop) return `there is no stop ${to}, only ${city?.stops.map((x) => x.id).join(', ')}`; const at = one.game?.marks?.[to]?.at, p = one.game?.hero?.pos; if (!at || !p || Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z) >= 25) { one.left = true; city.go(stop.id); } return ''; };
/** Runs in the page: is he there, free, and is the picture of the way there gone? Before that the map takes no other journey. In another place `one` is a new one; within the city he is near the stop */
const arrived = (to) => { const { left, game, town, veiled } = window.one ?? {}, at = game?.marks?.[to]?.at, p = game?.hero?.pos; return !!town && !veiled && !!p && !document.getElementById('first') && !document.body.classList.contains('loading') && (!left || (!!at && Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z) < 25)); };
/** Runs in the page: how far it has come */
const standing = () => ({ step: document.documentElement.dataset.step, says: document.getElementById('wait')?.textContent ?? '', things: window.one?.screen?.renderer?._objects?._renderObjects?.size, districts: Object.entries(Object.fromEntries(window.__city?.dress.all ?? [])).filter(([, is]) => is === 'comes' || is?.entering).map(([id]) => id) });
/** Runs in the page: how the districts near him are */
const districts = () => Object.fromEntries([...window.__city?.dress.all ?? []].map(([id, is]) => [id, typeof is === 'string' ? is : 'stands']));
/** ms a journey may take: 6 to 17 s are usual on GitHub's machines */ const LONGEST = 60_000;
async function goesTo(run, to, wrong, soon) {
  lost.on = !!LOST;
  const no = await run(travels, to); if (no) { wrong.push(no); return; } const t0 = Date.now(); let there = false; while (!there && !wrong.length && Date.now() - t0 < LONGEST) { await rest(300); /* (the map takes nobody while a gang is after him: he asks again) */ await run(travels, to).catch(() => ''); there = await run(arrived, to).catch((e) => (/context|navigat/i.test(e.message) ? false : Promise.reject(e))); }
  const took = ((Date.now() - t0) / 1000).toFixed(0); if (!there) { const is = await run(standing).catch(() => ({})); wrong.push(`he does not come to ${to}: after ${took} s the page is at "${is.step}" and says "${is.says}", with ${is.things} things to draw`); return; }
  // (a fault of 23 December came only when he left again while a neighbour was still coming in: `soon` leaves after 1.5 s)
  if (soon) { await rest(1500); const { districts: come } = await run(standing); console.log(`    he is at ${to} after ${took} s, and goes on at once${come.length ? `, while ${come.join(', ')} still ${come.length > 1 ? 'come' : 'comes'} in` : ''}`); } else { console.log(`    he is at ${to} after ${took} s`); await shaded(run, `on the way to ${to}`, wrong); }
  if (LOST && there) {
    const t1 = Date.now(); let is; do { await rest(500); is = await run(districts); } while (/broken|comes/.test(JSON.stringify(is)) && Date.now() - t1 < 60_000);
    console.log(`    districts: ${JSON.stringify(is)}. Asked for: ${[...lost.times].map(([name, n]) => `${name} ${n} times`).join(', ')}`);
    if (is[to.split('/')[0]] !== 'stands' || /broken/.test(JSON.stringify(is))) wrong.push(`a district whose script was refused ${LOST} times does not stand: ${JSON.stringify(is)}`);
  }
}

const online = /^https?:/.test(where), server = online ? null : await serve(where, refuses), base = online ? where.replace(/\/?$/, '/') : `http://127.0.0.1:${server.address().port}/`;
/** Which file a fault is about, by its words */
const ABOUT = [[/ \(([\w-]+)\): /, 'src/districts/'], [/without \.\/(open\/\S+?\.ts)/, 'src/zone/'], [/without (?:\.\.\/)+(one\/stories\/\S+?\.ts)/, 'src/'], [/(?:without the .+? of|^district) ([\w-]+):/, 'src/districts/'], [/without ([\w-]+):/, 'src/zone/open/', '.ts']];
const fileOf = (line) => { for (const [is, folder, end = ''] of ABOUT) { const name = is.exec(line)?.[1]; if (name) return `${folder}${name}${end}`; } return null; };
/** On GitHub: the last commit that touched it, up to the one that is tried. Nothing if it can't be had */
async function lastTo(path) {
  const { GITHUB_REPOSITORY: repo, GITHUB_SHA: tip, COMMIT, GH_TOKEN } = process.env; if (!repo) return null;
  try { const got = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=1&sha=${COMMIT || tip}&path=${encodeURIComponent(path)}`, { headers: GH_TOKEN ? { authorization: `Bearer ${GH_TOKEN}` } : {}, signal: AbortSignal.timeout(10_000) }), [last] = got.ok ? await got.json() : []; return last ? `${last.sha.slice(0, 8)} ${last.commit.message.split('\n')[0]}` : null; } catch { return null; }
}
/** First of all, for whoever looks why nothing was published: each fault in one line, with the saves that have it, its file and that file's last commit */
async function sayFaults(all) {
  const by = new Map(); for (const { save, wrong } of all) for (const line of new Set(wrong.map((w) => String(w).split('\n')[0].replace(/: (?:\w*Error: )+/, ': ')))) by.set(line, [...(by.get(line) ?? []), save.name]);
  for (const [line, names] of by) { const path = fileOf(line), last = path && await lastTo(path); console.log(`${process.env.CI ? '::error::' : ''}save ${names.join(', ')}: ${line.slice(0, 400)}${last ? ` | last commit to ${path}: ${last}` : path ? ` | see ${path}` : ''}`); }
}

const browser = await launch(), queue = [...saves], all = [];
await Promise.all(Array.from({ length: TABS }, async () => {
  for (let save = queue.shift(); save; save = queue.shift()) {
    let is = await open(browser, base, save);
    // (nothing broke, but it took too long: that may be the machine, so it gets a second chance. The chip in software gets lost at times, too)
    if (is.wrong.length && (is.wrong.every((line) => /^(the city is not there|no row|the page is stuck)/.test(line)) || (SHADERS && is.wrong.some((line) => /WebGPU Device Lost/.test(line))))) { console.log(`slow   ${save.name}: ${is.wrong[0]} Once more.`); is = await open(browser, base, save); }
    all.push({ save, ...is });
  }
}));
await browser.close(); server?.close(); server?.closeAllConnections(); const broken = all.filter(({ wrong }) => wrong.length).length;
await sayFaults(all);
for (const { save, wrong, zone, pos, seconds } of all) {
  console.log(`${wrong.length ? 'BROKEN' : 'opens '} ${save.name}, ${seconds.toFixed(1)} s${pos ? `, at ${said(pos)}` : ''}${zone ? `, ${zone}` : ''}. ${save.what}.`);
  for (const line of new Set(wrong.slice(0, 6))) console.log(`    ${String(line).slice(0, 500).replaceAll('\n', '\n    ')}`);
}
console.log(broken ? `${broken} of ${saves.length} saves do not open the city.` : `All ${saves.length} saves open the city.`);
process.exitCode = broken || !saves.length ? 1 : 0;
