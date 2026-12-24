// Stills of a page, taken for everybody by one run: it opens the browser once, and a page once for all who want the same one.
//
//   node tools/stills.mjs page='/one/?at=wreck' go=3 shot=/tmp/a.png go=2 shot=/tmp/b.png
//
// The steps are done in their order:
//   page=/one/?at=dark     the page, on the server for everybody (tools/pages.mjs: the working tree as it is); a whole address goes to a server of yours.
//                          The mission page gets new, mute, still and ratio by itself, so it moves only by `go`, however busy the Mac is
//   view=1280x720          the window (1280x720 without it), before the first picture. Narrower than 500 or lower than 450 (390x844, 844x390) it is a PHONE: fingers, no mouse, `pointer: coarse`, so the page
//                          shows its phone's looks, counts and lamps, and the answer says "a phone". phone=0: only a narrow window of a computer
//   at=west-market/stop    puts him there in the city and goes on as soon as everything round him stands: no waiting by guess, no loop of your own. Also at=x,y,z,facing[,yaw[,pitch]],
//                          in metres and degrees (0 south, 90 east, 180 north; the lens looks the way he does unless yaw says otherwise). Wishes with at=, go=, wait= and shot= alone go on
//                          in a page that is open already, whoever opened it: 1 s instead of 20. A page is only used again while its files are as they are on the disk
//   look=90,-5             the lens turns where he stands, in degrees as in at= (yaw, then pitch if you like). Several views of one place are ONE wish, with one opening:
//                          at=west-market/stop go=1.5 shot=a.png look=90 shot=b.png look=180,-10 shot=c.png
//   beat=lamps             a mission goes to that beat in the same page, as if it were opened there: page='/one/?m=16&at=supper' go=1.5 shot=a.png beat=lamps go=1.5 shot=b.png
//                          Wishes for later beats of the mission that is open go on in its page by themselves
//   main=1                 what is pushed to main will do for this picture: while more than 20 wishes wait, one of GitHub's machines draws it (tools/draw-there.mjs)
//   mended=1               the same script failed twice and is refused now, for half an hour: say so when it was the page that you have mended. A changed script is another one
//   go=2.5                 so many seconds of the game, frame by frame (`window.one.go`; on other pages it waits so long)
//   wait=2                 so many seconds of the clock
//   press=KeyE             a key          js='one.run.beat.id'   something to do there; what it gives back is printed
//   shot=/path/a.png       a picture (.png or .jpg)
//   save=/path/a.json      the page opens with this save. Without it with none: every opening begins with an empty store. The file: what js='JSON.stringify({...localStorage})'
//                          printed, or Playwright's storageState
//
// A picture is taken only when the page has uncovered itself; if a beat holds it dark on purpose, that is said.
// At most two wishes of one helper wait at a time: a third takes the place of his oldest that nobody has begun, and both say so (the lead, 23 December).
// It ends when your pictures are there, with what the page said and its faults: 0 for well, 1 when something failed. Wishes without
// `press` and `js` for the same page and window share one opening of it. One browser takes them all and stays open: the first to come
// starts it, it stands before all others in the line, and closes when nobody has asked for ten minutes. A wish has 100 s: one place, one look; after 120 s
// in all, the opening included, it is given up and says so.
import { execFile, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { endsWithMe } from './browser-ends.mjs';
import { shared } from './pages.mjs';

const ROOT = resolve(import.meta.dirname, '..'), PORT = Number(process.env.PAGES_PORT ?? 47353), pause = (s) => new Promise((r) => setTimeout(r, s * 1000));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const read = (path) => { try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return null; } };
const write = (path, what) => { writeFileSync(`${path}.new`, JSON.stringify(what)); renameSync(`${path}.new`, path); };
// (the same folder for everybody on this Mac, whatever their TMPDIR says; elsewhere there is only the plain one)
const temp = process.platform === 'darwin' ? (await promisify(execFile)('getconf', ['DARWIN_USER_TEMP_DIR'])).stdout.trim() : tmpdir();
const folder = join(process.env.STILLS_DIR ?? join(temp, 'nine-dragon-stills'), 'everybody'), taker = join(folder, 'taker.json'), FAILED = join(folder, 'failed.json');
/** s without a wish after which the browser closes */ const IDLE = Number(process.env.STILLS_IDLE ?? 600);
/** so many wishes wait before GitHub's machines help (the lead, 23 December) */ const MANY = Number(process.env.STILLS_MANY ?? 20);
/** s after which a browser gives a wish up, whatever it is waiting for: of 483 wishes one ever took longer */ const MOST = Number(process.env.STILLS_MOST ?? 120);
/** what a browser of a run is at: its own process and its wishes. So a renewed run can begin beside the old one, and take each browser as it comes free */
const laneOf = (n) => join(folder, `lane-${n}.json`), others = () => [0, 1, 2, 3].map((n) => read(laneOf(n))).filter((l) => l && l.pid !== process.pid && alive(l.pid));
const PLAIN = new Set(['go', 'shot']);

/** a save handed over: { key: value }, from what a page printed or from Playwright's storageState */
export function saveOf(text) {
  let is = JSON.parse(text); if (typeof is === 'string') is = JSON.parse(is); if (Array.isArray(is?.origins)) is = Object.fromEntries(is.origins.flatMap((o) => o.localStorage ?? []).map((x) => [x.name, x.value]));
  if (!is || typeof is !== 'object' || Array.isArray(is) || !Object.values(is).every((x) => typeof x === 'string')) throw new Error("save= needs a file with { key: text }, as js='JSON.stringify({...localStorage})' prints it"); return is;
}

/** a place in the city: the name of a mark, or metres and degrees */
export function placeOf(how) {
  if (/^[a-z]/i.test(how)) return how; const n = how.split(',').map(Number); if (n.length < 4 || n.length > 6 || !n.every(Number.isFinite)) throw new Error(`at= is the name of a place, or x,y,z,facing[,yaw[,pitch]] in metres and degrees: ${how}`);
  const [x, y, z, facing, yaw, pitch] = n, turn = (d) => d * Math.PI / 180; return { at: { x, y, z }, facing: turn(facing), ...(yaw === undefined ? {} : { yaw: turn(yaw) + Math.PI }), ...(pitch === undefined ? {} : { pitch: turn(pitch) }) };
}
/** which way the lens looks: yaw and pitch in degrees, as in at= */
export function lookOf(how) { const n = how.split(',').map(Number); if (!how || n.length > 2 || !n.every(Number.isFinite)) throw new Error(`look= is yaw[,pitch] in degrees: ${how}`); return { yaw: n[0] * Math.PI / 180 + Math.PI, ...(n.length > 1 ? { pitch: n[1] * Math.PI / 180 } : {}) }; }
/** Runs in the page: the lens looks there, and has come to rest */
export const LOOKS = (to) => { const o = window.one, cam = o?.game?.cam; if (!cam) throw new Error('look= is for the game: this page has no lens of his'); Object.assign(cam, to); for (let i = 0; i < 12; i++) o.frame(1 / 60); return 1; };
/** Runs in the page: he stands there, and what is round him is dressed. Says how long it took, or what is still missing after so many seconds */
export const STANDS = async (to, most = 40) => {
  const o = window.one, g = o?.game, c = window.__city, t = performance.now(), secs = () => (performance.now() - t) / 1000; if (!g || !c) throw new Error('at= is for the city: this page has none'); const m = typeof to === 'string' ? g.marks[to] : to;
  if (!m) { const [d] = String(to).split('/'), near = Object.keys(g.marks).filter((k) => k.startsWith(`${d}/`)); throw new Error(`there is no place ${to}. ${near.length ? `There are ${near.slice(0, 40).join(', ')}` : 'No district of that name either'}`); }
  await c.ground.round(m.at); await c.dress.round(m.at); g.put(m); if (m.yaw !== undefined) g.cam.yaw = m.yaw; if (m.pitch !== undefined) g.cam.pitch = m.pitch;
  // (what comes to stand near him is seen, and it is fetched from 90 m on, measured from the lens, which stands some metres behind him: asked for at 90 m from him it never came, he stood there for 40 s and was beaten; what is farther off comes too, but nobody waits for it)
  const far = ({ min, max }) => Math.hypot(Math.max(min.x - m.at.x, 0, m.at.x - max.x), Math.max(min.y - m.at.y, 0, m.at.y - max.y), Math.max(min.z - m.at.z, 0, m.at.z - max.z)), near = c.dress.cards.filter((x) => far(x.box) < 82), waits = () => near.filter((x) => { const q = c.dress.all.get(x.id); return q !== 'broken' && (!q || q === 'comes' || q.entering); }).map((x) => x.id);
  let still = 0; while (still < 40 && secs() < most) { o.frame(1 / 60); still = waits().length ? 0 : still + 1; await new Promise((yes) => { setTimeout(yes, still ? 0 : 30); }); }
  const broken = near.filter((x) => c.dress.all.get(x.id) === 'broken').map((x) => x.id), late = waits(); return `${typeof to === 'string' ? to : 'there'} after ${secs().toFixed(1)} s, round him ${near.map((x) => x.id).join(', ') || 'only the city'}${late.length ? `. STILL MISSING: ${late.join(', ')}` : ''}${broken.length ? `. BROKEN: ${broken.join(', ')}` : ''}`;
};
/** Runs in the page: which files it was made of, and when it asked for each */
const MADE_OF = () => performance.getEntriesByType('resource').filter((e) => /\.(ts|js|mjs|css|json|bin)(\?|$)/.test(e.name) && !e.name.includes('/node_modules/')).map((e) => [e.name, performance.timeOrigin + e.startTime]);
/** Runs in the page: the districts one sees something of from those places */
const ROUND = (places) => { const g = window.one.game, all = new Set(); for (const p of places) { const m = typeof p === 'string' ? g.marks[p] : p; if (!m) return null; for (const { id, box: { min, max } } of window.__city.dress.cards) if (Math.hypot(Math.max(min.x - m.at.x, 0, m.at.x - max.x), Math.max(min.y - m.at.y, 0, m.at.y - max.y), Math.max(min.z - m.at.z, 0, m.at.z - max.z)) < 130) all.add(id); } return [...all]; };
/** The files of an open page that were changed on the disk since it read them. `made`: [address, when]. Only a page server gives the repository's files by their own path */
export const old = (made, root, port = PORT) => made.flatMap(([name, when]) => { const u = new URL(name), path = decodeURIComponent(u.pathname), file = path.startsWith('/@fs/') ? path.slice(4) : root && Number(u.port) === port ? join(root, 'pages', path) : ''; if (!file) return []; try { return statSync(file).mtimeMs > when ? [file] : []; } catch { return path.startsWith('/@fs/') ? [file] : []; } });
/** ... without those of districts that a wish does not see: `near`, the ones round its places. A builder saves a file of his own every minute, and nobody else's picture is another for it */
export const matters = (files, near) => files.filter((f) => { const d = /\/src\/districts\/([^/]+)\//.exec(f)?.[1]; return !d || !near || near.includes(d); });

/** a window as it is written: 390x844 is a phone by itself, `390x844 narrow` a computer's small window */
export const windowOf = (view) => { const [width, height] = view.match(/\d+/g).map(Number); return { width, height, phone: !view.endsWith(' narrow') && (width < 500 || height < 450) }; };
/** runs in the page before all else: a phone is told at the door that the game is not ready for it, and whoever wants to goes on. A picture wants to (pages/one/page.ts) */
export const ANYWAY = "try{sessionStorage.setItem('nine-dragon anyway','yes')}catch{}";
/** what is asked for, from the words of the command */
export function wishOf(words) {
  const wish = { page: null, view: '1280x720', steps: [] };
  for (const word of words) {
    const at = word.indexOf('='), what = word.slice(0, at), how = word.slice(at + 1);
    if (what === 'page') wish.page = how; else if (what === 'view') wish.view = how; else if (what === 'phone') wish.phone = how !== '0'; else if (what === 'alone') wish.alone = how !== '0'; else if (what === 'main') wish.main = how !== '0'; else if (what === 'mended') wish.mended = how !== '0'; else if (what === 'save') wish.save = saveOf(readFileSync(how, 'utf8'));
    else if (what === 'go' || what === 'wait') { if (!(Number(how) >= 0)) throw new Error(`${what} needs seconds: ${word}`); wish.steps.push([what, Number(how)]); }
    else if (what === 'press' || what === 'js') wish.steps.push([what, how]); else if (what === 'at') wish.steps.push([what, placeOf(how)]); else if (what === 'look') wish.steps.push([what, lookOf(how)]); else if (what === 'beat') { if (!/^[\w-]+$/.test(how)) throw new Error(`beat= is the name of a beat: ${word}`); wish.steps.push([what, how]); }
    else if (what === 'shot') { if (!/\.(png|jpe?g)$/.test(how)) throw new Error(`a picture ends in .png or .jpg: ${word}`); wish.steps.push([what, resolve(how)]); }
    else throw new Error(`unknown: ${word}`);
  }
  if (!wish.page) throw new Error('page= is missing'); if (!/^\d+x\d+$/.test(wish.view)) throw new Error('view= is like 1280x720');
  if (wish.phone && !windowOf(wish.view).phone) throw new Error(`phone=1 needs a phone's window, such as view=390x844: ${wish.view} is a computer's`); if (wish.phone === false && windowOf(wish.view).phone) wish.view += ' narrow'; delete wish.phone;
  if (!wish.steps.some(([what]) => what === 'shot')) throw new Error('no shot= : nothing to take');
  const long = wish.steps.reduce((t, [what, how]) => t + (what === 'go' || what === 'wait' ? how : 0), 0); if (long > 100) throw new Error(`go and wait are in seconds, and a wish has 100 of them: this one asks for ${long}`);
  return wish;
}

/** the address of a wish: the mission page stands still by itself and begins anew */
export function addressOf(page, port = PORT) {
  const url = new URL(page, `http://localhost:${port}`);
  if (/\/one\/?$/.test(url.pathname)) for (const [k, v] of [['new', '1'], ['mute', '1'], ['still', '1'], ['ratio', '1']]) if (!url.searchParams.has(k)) url.searchParams.set(k, v);
  return String(url);
}

/** Openings of pages, and who is served by each. Wishes that only go on and take pictures share one: their moments are put in one order. */
export function rounds(wishes, port = PORT) {
  const out = [];
  for (const one of wishes) {
    const url = addressOf(one.page, port), plain = !one.save && one.steps.every(([what]) => PLAIN.has(what)), same = plain && out.find((o) => o.plain && o.url === url && o.view === one.view);
    if (same) same.wishes.push(one); else out.push({ url, view: one.view, plain, wishes: [one] });
  }
  for (const o of out) {
    if (!o.plain) { o.steps = o.wishes[0].steps.map(([what, how]) => ({ what, how, for: o.wishes[0].id })); continue; }
    const shots = o.wishes.flatMap((one) => { let t = 0; return one.steps.flatMap(([what, how]) => (what === 'go' ? ((t += how), []) : [{ what, how, t, for: one.id }])); }).sort((a, b) => a.t - b.t);
    let t = 0; o.steps = shots.flatMap(({ t: at, ...shot }) => { const go = at - t; t = at; return go > 1e-9 ? [{ what: 'go', how: go }, shot] : [shot]; });
  }
  return out;
}

/** What a mission's page shows (runs in the page): 'clear' only when a place's first pictures are whole and the black has faded */
export const SHOWS = `(()=>{const o=window.one,b=document.getElementById('black');if(!o||!o.game)return 'no game';if(o.veiled||o.run.phase==='opens')return 'covered';if(!b)return 'clear';return b.classList.contains('on')?'dark':+getComputedStyle(b).opacity>.01?'fading':'clear'})()`;
/** Waits until the page shows itself, so that no picture is of the black before it. A page that stands still is drawn by hand meanwhile. */
export async function uncovered(ab, seconds, wait = pause) {
  let is = '', dark = 0; const end = Date.now() + seconds * 1000;
  await ab('eval', `clearInterval(window.__p);window.__p=setInterval(()=>{const s=${SHOWS};if((s==='covered'||s==='no game')&&window.one)window.one.frame(1/60)},50);1`);
  try {
    do {
      is = (await ab('eval', SHOWS)).replace(/"/g, ''); if (is === 'clear') return is;
      const says = await ab('eval', 'document.getElementById("wait")?.textContent||""'); if (/not start/.test(says)) throw new Error(`the page says that it could not start: ${says}`);
      if (is === 'dark' && ++dark > 10) return is; if (is !== 'dark') dark = 0;   // (a beat may be played behind the black on purpose)
      await wait(.2);
    } while (Date.now() < end);
    return is;
  } finally { await ab('eval', 'clearInterval(window.__p);1').catch(() => ''); }
}

/** the mission of this page begins at that beat, or at its first */
async function begins(ab, beat) {
  await ab('eval', `(()=>{const r=one.run,b=${JSON.stringify(beat ?? '')}||r.beats[0].id;if(!r.beats.some((x)=>x.id===b))throw new Error('this mission has no beat '+b+'. It has '+r.beats.map((x)=>x.id).join(', '));r.begin(b);one.frame(1/60);return 1})()`);
  const is = await uncovered(ab, 60); if (is === 'no game' || is === 'covered') throw new Error(`the beat ${beat} had not begun after 60 s`);
}

const waiting = () => (existsSync(folder) ? readdirSync(folder) : []).filter((n) => /^wish-.*\.json$/.test(n)).map((n) => read(join(folder, n))).filter((w) => w && alive(w.pid)).sort((a, b) => a.at - b.at);

class Late extends Error {}

/** Waits until the server has given the page once: under load that took 97 s, and the page's own 100 s ran meanwhile. */
export async function answered(url, seconds = 180) {
  try { const r = await fetch(url, { signal: AbortSignal.timeout(seconds * 1000) }); await r.text(); return r.ok; } catch { return false; }
}

/** the port a Chrome chose for itself, from the file it writes into its folder; 0 while there is none */
export const portOf = (file) => { try { return Number(readFileSync(file, 'utf8').split('\n')[0]) || 0; } catch { return 0; } };
const KEYS = { Enter: 13, Escape: 27, Space: 32, Tab: 9, ShiftLeft: 16, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
/** One Chrome of its own, spoken to directly: the words are agent-browser's, but each of those was a program of its own and took 1 to 3 s on a full
 *  Mac, ten times a still. Its folder stays, so what was made of the shaders is there the next time. Started at the first word after a `close`. */
async function browser(n = 0) {
  let chrome = null, ws = null, tab = null, id = 0, load = null, port = 0; const open = new Map(), wrong = [], heard = [];
  const end = () => { try { chrome?.kill(); } catch { /* gone */ } chrome = ws = null; for (const no of open.values()) no({ error: { message: 'the browser ended' } }); open.clear(); };
  process.on('exit', end);
  const send = (method, params = {}, ms = 100_000) => new Promise((yes, no) => { const n = ++id, late = setTimeout(() => { open.delete(n); no(new Error(`${method}: no answer after ${ms / 1000} s`)); }, ms); open.set(n, (d) => { clearTimeout(late); if (d.error) no(new Error(d.error.message)); else yes(d.result); }); ws.send(JSON.stringify({ id: n, method, params })); });
  const start = async () => {
    const dir = join(folder, `chrome${n || ''}`), said = join(dir, 'DevToolsActivePort'); port = 0; for (const old of [said, join(dir, 'SingletonLock')]) rmSync(old, { force: true });
    chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0' /* (a free one of its own choice, written into its folder: a helper's run once took hold of the fixed one) */, `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--use-mock-keychain', '--password-store=basic', '--enable-unsafe-webgpu', '--hide-scrollbars', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' }); endsWithMe(chrome, dir);
    let page = null; for (let i = 0; i < 150 && !page; i++) { await pause(.2); port = portOf(said); if (port) page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); } if (!page) { end(); throw new Error('Chrome did not start'); }
    await speak(page);
  };
  /** the tab it speaks to */ const speak = async (page) => {
    tab = page.id; ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((yes, no) => { ws.onopen = yes; ws.onerror = () => no(new Error('Chrome does not answer')); }); const me = ws; ws.onclose = () => { if (ws === me) end(); };
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)?.(d); open.delete(d.id); return; }
      if (d.method === 'Page.loadEventFired') load?.(); if (d.method === 'Page.javascriptDialogOpening') void send('Page.handleJavaScriptDialog', { accept: true }).catch(() => 0);
      if (d.method === 'Runtime.consoleAPICalled') { heard.push(d.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300)); if (heard.length > 40) heard.shift(); }
      if (d.method === 'Runtime.exceptionThrown') wrong.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); };
    await send('Runtime.enable'); await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: `performance.setResourceTimingBufferSize(20000);${ANYWAY}` });
  };
  const DO = {
    async set(_, view) { const { width, height, phone } = windowOf(view); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: phone, screenWidth: width, screenHeight: height }); await send('Emulation.setTouchEmulationEnabled', { enabled: phone, maxTouchPoints: phone ? 5 : 1 }); return ''; },
    async open(url) { const done = new Promise((yes) => { load = yes; }), is = await send('Page.navigate', { url }); if (is.errorText) throw new Error(`${url}: ${is.errorText}`); await Promise.race([done, pause(60)]); return ''; },
    /** an empty store for that address, and the save in it that was handed over: all helpers' pages share this browser's (22 December: pictures opened in the place another had saved) */
    async empty(url, save) {
      await send('Storage.clearDataForOrigin', { origin: new URL(url).origin, storageTypes: 'local_storage,indexeddb,cache_storage,service_workers,websql' });
      return save ? (await send('Page.addScriptToEvaluateOnNewDocument', { source: `if(location.origin===${JSON.stringify(new URL(url).origin)}&&!localStorage.length)for(const [k,v] of Object.entries(${JSON.stringify(save)}))localStorage.setItem(k,v)` })).identifier : '';
    },
    async eval(code) { const is = await send('Runtime.evaluate', { expression: code, returnByValue: true, awaitPromise: true, userGesture: true }); if (is.exceptionDetails) throw new Error(is.exceptionDetails.exception?.description ?? is.exceptionDetails.text); return JSON.stringify(is.result?.value) ?? ''; },
    async press(code) { const key = /^Key[A-Z]$/.test(code) ? code[3].toLowerCase() : /^Digit\d$/.test(code) ? code[5] : code === 'Space' ? ' ' : code.length === 1 ? code : code.replace(/(Left|Right)$/, (x) => (/^Arrow/.test(code) ? x : '')), word = code.length === 1 && /[a-z]/i.test(code) ? `Key${code.toUpperCase()}` : code, windowsVirtualKeyCode = KEYS[code] ?? key.toUpperCase().charCodeAt(0);
      for (const type of ['keyDown', 'keyUp']) { await send('Input.dispatchKeyEvent', { type, key, code: word, windowsVirtualKeyCode, ...(type === 'keyDown' && key.length === 1 ? { text: key } : {}) }); if (type === 'keyDown') await pause(.06); } return ''; },
    async screenshot(path) { const is = await send('Page.captureScreenshot', { ...(/\.jpe?g$/.test(path) ? { format: 'jpeg', quality: 88 } : { format: 'png' }) }); writeFileSync(path, Buffer.from(is.data, 'base64')); return path; },
    /** what the page wrote for its makers, the newest last */ async console() { return heard.join('\n'); },
    async errors(clear) { if (clear) heard.length = 0; const said = wrong.join('\n'); if (clear) wrong.length = 0; return said; },
  };
  /** a new empty tab instead of the one just used: what that held goes back, on the graphics chip too */
  const fresh = async () => { if (!ws) return; const was = tab, old = ws, page = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); await speak(page); old.close(); await fetch(`http://127.0.0.1:${port}/json/close/${was}`).catch(() => 0); };
  return async (what, ...how) => { if (what === 'fresh') { try { await fresh(); } catch { end(); } return ''; } if (what === 'close') { end(); await pause(.5); return ''; } if (!ws) await start(); return DO[what](...how); };
}

/** whose wish it is: the helper's folder, as the picture's path names it */
export const whose = (w) => { const path = w.steps.find(([what]) => what === 'shot')?.[1] ?? ''; return /scratchpad\/([^/]+)\//.exec(path)?.[1] ?? dirname(path); };
/** ... and '' when that folder belongs to nobody alone */ const helperOf = (w) => (/scratchpad\/[^/]+\//.test(w.steps.find(([what]) => what === 'shot')?.[1] ?? '') ? whose(w) : '');
/** Which of a helper's wishes make room for his new one, so that two of his wait at most: his oldest that no browser has begun (`taken`: the numbers of those that are begun) */
export const crowd = (all, mine, taken = new Set()) => { const who = helperOf(mine), his = who ? all.filter((w) => w.id !== mine.id && !taken.has(w.id) && helperOf(w) === who).sort((a, b) => a.at - b.at) : []; return his.slice(0, Math.max(0, his.length - 1)); };
/** the places a wish looks at, by name: marks, metres to the nearest ten, or a mission's beat */
export const spotsOf = (w) => { const m = missionOf(addressOf(w.page)), tens = (v) => Math.round(v / 10) * 10; if (m) return [`mission ${new URL(m.url).searchParams.get('m')}${m.at ? ` at ${m.at}` : ''}`];
  return [...new Set(w.steps.flatMap(([what, how]) => (what === 'at' ? [typeof how === 'string' ? how : `${tens(how.at.x)},${tens(how.at.y)},${tens(how.at.z)}`] : what === 'js' ? [...how.matchAll(/\bmarks\[['"]([\w/-]+)['"]\]/g)].map((x) => x[1]) : [])))]; };
/** `book`: [who, place, when] of the last ten minutes. Gives the book with this wish in it, and a word when he had asked for the same place already */
export const twiceAt = (book, w, now = Date.now()) => { const who = whose(w), left = book.filter(([, , at]) => now - at < 600_000), spots = spotsOf(w), was = left.filter(([name, spot]) => name === who && spots.includes(spot)).at(-1);
  return { book: [...left, ...spots.map((spot) => [who, spot, now])], says: was ? `(You asked for ${was[1]} ${Math.max(1, Math.round((now - was[2]) / 60_000))} min ago as well. Several views of one place go into one wish, with one opening of the page: ${/^mission/.test(was[1]) ? "page='/one/?m=...&at=...'" : `at=${was[1]}`} go=1.5 shot=a.png look=90 shot=b.png look=180,-10 shot=c.png)` : '' }; };
/** who let GitHub draw, and what came of it: there.txt beside the wishes */ export const noteThere = (w, how, ok, why = '') => { try { mkdirSync(folder, { recursive: true }); appendFileSync(join(folder, 'there.txt'), `${JSON.stringify({ at: new Date().toISOString().slice(0, 19), who: whose(w), how, ok, why: why.slice(0, 200) })}\n`); } catch { /* only a note */ } };
/** does it go before all others? Its folder or a piece of its page's address stands in `first.json` beside the wishes: only on the lead's word */
export const ahead = (w, names) => (names ?? []).some((name) => whose(w) === name || w.page.includes(name));
/** Whoever has waited longest comes first, but nobody with more than two at a time: a caller's third and later wishes stand behind everybody's first two (the lead, 22 December 23:50).
 *  At every second opening of the first browser those the lead named stand before all */
export const queue = (wishes, names, turn) => { const old = [...wishes].sort((a, b) => a.at - b.at), his = new Map(), late = new Map(old.map((w) => { const n = his.get(whose(w)) ?? 0; his.set(whose(w), n + 1); return [w, n >= 2 ? 1 : 0]; }));
  return old.sort((a, b) => (turn ? ahead(b, names) - ahead(a, names) : 0) || late.get(a) - late.get(b) || a.at - b.at); };
/** the address with its words in one order, and one name for this Mac: two may write the same page differently */
export const same = (url) => { const u = new URL(url); u.searchParams.sort(); if (u.hostname === 'localhost') u.hostname = '127.0.0.1'; return String(u); };
/** Does a wish leave the page as it was, but for where he stands and where the lens looks? Only what is known to change nothing else counts; a key, any other call or an assignment does not */
const HARMLESS = new Set(['put', 'round', 'setTimeout', 'Promise', 'stringify', 'toFixed', 'map', 'filter', 'slice', 'join', 'abs', 'hypot', 'PI', 'Number', 'String', 'values', 'keys', 'entries', 'then', 'now', 'getObjectByName', 'querySelector', 'y', 'r', 'ok', 'done', 'yes']);
export const clean = (steps) => steps.every(([what, how]) => what !== 'press' && (what !== 'js' || ((code) => [...code.matchAll(/([\w$]+)\s*\(/g)].every(([, name]) => HARMLESS.has(name) || ['async', 'await', 'if', 'for', 'return'].includes(name))
  && !/(\+\+|--|\b(delete|eval|function)\b)/.test(code) && !/[^=!<>]=(?![=>])/.test(code.replace(/\b(const|let|var)\s+[\w$]+\s*=/g, ' ').replace(/\bcam\.(yaw|pitch)\s*=(?!=)/g, ' ')))(how.replace(/'[^']*'|"[^"]*"/g, "''"))));
/** May this wish go on in the page the last one left open? Opening is 15 s of a wish's 25. Only for the same address and window, only on the city's page, and only
 *  if it says itself where he stands (put) before its first picture: a mission's page has played on, and another helper's changes are not to be seen in it: another helper's wish goes on
 *  only after wishes that changed nothing (clean). And only while the files of the page are as they are on the disk (old, matters), so that it holds what he has written by now. `alone=1` forbids it. */
/** a computer's window: such a page may be made larger or smaller while it is open */ const large = (view) => { const { width, height } = windowOf(view); return width >= 1000 && height >= 600; };
export const follows = (last, w) => { const first = w.steps.findIndex(([what]) => what === 'shot'); return !w.alone && !w.save && !last.save && last.ok && (last.who === whose(w) || !!last.clean) && (last.view === w.view || large(last.view) && large(w.view)) && same(last.url) === same(addressOf(w.page)) && /[?&]city\b/.test(last.url) && !/[?&]m=/.test(last.url)
  && w.steps.slice(0, first).some(([what, how]) => what === 'at' || what === 'js' && /\bput\(/.test(how)); };
/** Two wishes for one mission, that begin at different beats of it: its address without the beat; null when it is no mission's page */
export const missionOf = (url) => { const u = new URL(url), m = u.searchParams.get('m'); if (!m || !/\/one\/?$/.test(u.pathname)) return null; const at = u.searchParams.get('at'); u.searchParams.delete('at'); return { url: same(String(u)), at }; };
/** May this wish begin at its own beat in the page of that mission that is open? (`run.begin(beat)` is what the page itself does with `at=`.) Only if nothing was changed in it, and only forwards, as the story goes:
 *  what a later beat has broken or opened may still be so in an earlier one. `beats`: the mission's, in their order; `now`: the one it is at. Gives the number of the beat, -1 for no */
export const beatFor = (last, w, beats, now) => { const a = missionOf(last.url), b = missionOf(addressOf(w.page)); if (!a || !b || a.url !== b.url || w.alone || w.save || last.save || !last.ok || !last.clean || last.view !== w.view) return -1; const k = b.at === null ? 0 : beats.indexOf(b.at); return k > beats.indexOf(now) ? k : -1; };
/** The folders and files a wish looks at: the districts its places are named after, or its mission. Null when that is not to be seen from it (a place by its metres) */
export const partsOf = (w) => { const m = new URL(addressOf(w.page)).searchParams.get('m'), at = w.steps.filter(([what]) => what === 'at').map(([, how]) => how); if (m) return [`src/one/m${m}`, `src/one/m${m}.ts`, `src/one/m${m}-*`];
  return at.length && at.every((how) => typeof how === 'string') ? [...new Set(at.map((how) => `src/districts/${how.split('/')[0]}`))] : null; };
/** which files in them are not as on main at GitHub, whoever has them open */
const openHere = (parts) => { if (!parts) return []; const git = (...a) => spawnSync('git', ['-C', ROOT, ...a], { encoding: 'utf8' }).stdout?.split('\n').filter(Boolean) ?? []; return [...new Set([...git('diff', '--name-only', 'origin/main', '--', ...parts), ...git('ls-files', '--others', '--exclude-standard', '--', ...parts)])]; };
export const advice = (words, parts, open, n) => { const line = ['node', 'tools/stills.mjs', ...words.filter((w) => !w.startsWith('main=')), 'main=1'].map((w) => (/^[\w=.,:/-]+$/.test(w) ? w : `'${w.replaceAll("'", "'\\''")}'`)).join(' ');
  if (open.length) return `(${n} wishes wait. GitHub cannot draw this one: ${open.slice(0, 3).join(', ')}${open.length > 3 ? ` and ${open.length - 3} more` : ''} are not on main as they are here)`;
  return parts ? `(${n} wishes wait. All of ${parts[0]} is on main. If you have changed nothing else for this picture, end this and let GitHub draw it, in 3 to 6 min:\n${line})` : `(${n} wishes wait. If what is pushed to main will do for this picture, end this and let GitHub draw it, in 3 to 6 min:\n${line})`; };
/** One caller's script, whatever its address and its files are called; without a script, the page. Of 400 openings 57 failed, a fifth of all the time, mostly the same script again and again */
export const scriptOf = (w) => { const own = w.steps.filter(([what]) => what === 'js' || what === 'press').map(([, how]) => String(how).replace(/\/scratchpad\/\S*?\.(png|jpe?g)/g, '')); return createHash('sha256').update(JSON.stringify([whose(w), own.length ? own : [same(addressOf(w.page)), w.steps.filter(([what]) => what !== 'shot')]])).digest('hex').slice(0, 16); };
/** what is known of scripts that failed: `book`, by script. One good picture, half an hour or `mended` and it is forgotten. Gives why this one is refused, or '' */
export const refused = (book, w, now = Date.now()) => { const is = book[scriptOf(w)]; return !is || is.n < 2 || w.mended || now - is.at > 1800_000 ? '' : `Not taken: this script failed ${is.n} times, last at ${new Date(is.at).toTimeString().slice(0, 5)}, and the others waited for it each time. It said:\n${is.said}\nChange the script, or, if the fault was in the page and is mended, add mended=1.`; };
export const counted = (book, w, ok, said, now = Date.now()) => { const left = Object.fromEntries(Object.entries(book).filter(([, x]) => now - x.at < 1800_000)), k = scriptOf(w), n = w.mended ? 0 : left[k]?.n ?? 0; delete left[k]; return ok ? left : { ...left, [k]: { n: n + 1, at: now, said } }; };
/** how many wishes must wait before browser n helps: the second from four; the third from eight and the fourth from fifteen, both only while the Mac has memory to spare (the line lets a page run in from 50 % and its 3 GB). A
 *  page of the city holds 5 GB: so both begin while the others hold under 12, and what is `up` goes on until all hold 16; at 20 the line would stop the run. The third begins at 60 % free and goes on to 56 (the lead,
 *  22 December 20:32: many builders have the stills alone, and the line lets three page runs in instead of four for it) */
export const helps = (n, wait, free, held, up = false) => wait >= [1, 4, 8, 15][n] && (n < 2 || (free >= (up ? [56, 59] : [60, 64])[n - 2] && held < (up ? 16 : 12)));
/** the folder the shared page server stands on, '' while none runs. A run begun from a copy of the repository has another folder than that, and once waited for its own until it died */
export const home = async () => { try { return await (await fetch(`http://localhost:${PORT}/__shared`, { signal: AbortSignal.timeout(20_000) })).text(); } catch { return ''; } };
/** per cent of the memory free, by the Mac itself */
const free = () => Number(spawnSync('/usr/sbin/sysctl', ['-n', 'kern.memorystatus_level'], { encoding: 'utf8' }).stdout) || 0;
/** GB this run and its browser hold, as the line measured them in the last seconds (tools/ship/room.py); 0 when it did not */
const holds = () => { const is = read(join(temp, 'nine-dragon-room/holds.txt')); return is && Date.now() / 1000 - is[0] < 30 ? is[1][process.env.STILLS_SEAT ?? String(process.pid)]?.[0] ?? 0 : 0; };

/** Is it time for a new browser? Over 4 GB for each that is open (the line measures them only together), or after fifteen pictures (the lead, 23 December 00:26) */
export const heavy = (held, open) => held > 4 * Math.max(1, open);
/** May a wish still go on in the page that is open? A page of the city holds 3 to 4 GB by itself, so by the rule above hardly any second wish did: 66 wishes took 63 openings (23 December). To open the same page
 *  anew costs as much memory and 12 s more */
export const roomy = (held, open) => held <= 5 * Math.max(1, open);
/** Is another browser at this caller's page for the same address already? Then the wish waits for that one, and no second page is opened for it. `lanes`: what each browser has open */
export const saved = (w, lanes) => lanes.some((l) => l.times < 8 && l.who === whose(w) && follows({ ...l, ok: true }, w));
/** How many browsers may there be? One while a heavy run the lead put first waits for memory (its waiter writes wants.txt every few seconds), else what the line says in browsers.txt: two while the opening
 *  walks and the checker's runs come first, else four (the lead, 23 December 00:20). Looked up every three seconds in the line's folder (tools/ship/room.py: rush) */
const LINE = process.env.STILLS_LINE ?? join(temp, 'nine-dragon-room'); let looked = [0, 4];
export const most = (at = LINE, now = Date.now()) => {
  if (at === LINE && now - looked[0] < 3000) return looked[1];
  const is = now / 1000 - (read(join(at, 'wants.txt'))?.[0] ?? 0) < 20 ? 1 : ((is) => (is && now / 1000 - is[0] < 45 ? is[1] : 4))(read(join(at, 'browsers.txt')));
  if (at === LINE) looked = [now, is]; return is;
};

/** does the line ask for a browser's memory at once, in the middle of its wish? Then all but the first are ended, and their wishes come again in their old places */
export const now_ = (at = LINE, now = Date.now()) => { const is = read(join(at, 'browsers.txt')); return !!is?.[2] && now / 1000 - is[0] < 20; };

/** the run that has its place in the line: serves all wishes, also those that come while it is at it */
async function take() {
  const other = read(taker); if (other?.in && other.pid !== process.pid && alive(other.pid)) return;   // (two at once would share one browser)
  write(taker, { pid: process.pid, in: true });
  let last = Date.now(), renewed = 0; const busy = new Set(), going = new Set(), open = new Set(), pages = new Map(), full = () => Date.now() - renewed > 12_000 /* (the line measures every eight) */ && heavy(holds(), open.size + others().length); let newest = 0;   /* (when a browser was last begun: its memory shows only after a while) */ const ends = Date.now() + 3 * 3600_000, own = statSync(import.meta.filename).mtimeMs, changed = () => { try { return statSync(import.meta.filename).mtimeMs !== own; } catch { return false; } }; for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130));
  // (a changed tool begins at once in the same place of the line, beside this run, and gets each browser when that is through with its wish: once all waited for one that slept)
  let next = null; const renew = () => { if (next || !changed() || Date.now() > ends) return; next = new Promise((yes) => { write(taker, { pid: process.pid }); const run = spawn(process.execPath, [import.meta.filename, '--take'], { stdio: 'inherit', env: { ...process.env, STILLS_SEAT: process.env.STILLS_SEAT ?? String(process.pid) } }); process.on('exit', () => run.kill()); run.on('exit', yes); }); };
  const look = setInterval(renew, 1000);
  const lane = async (n) => { while (others().some((l) => l.n === n)) await pause(.3); const at = (wishes) => write(laneOf(n), { n, pid: process.pid, wishes }); at([]);
    const own_ = await browser(n), ab = async (...what) => { if (what[0] === 'close') { open.delete(n); renewed = Date.now(); } else if (what[0] === 'open') open.add(n); return own_(...what); }; let opened = 0, bare = true, turn = 0, kept = null, cut = false; const gives = setInterval(() => { if (n && open.has(n) && going.has(n) && !cut && now_()) { cut = true; void ab('close').catch(() => ''); } }, 1000); try {
    /** the first of them for whom the open page is still right */ const fits = async (all) => {
      if (!all.length) return null; const made = await ab('eval', `(${MADE_OF})()`).then(JSON.parse).catch(() => null), files = made && old(made, await home()); if (!files) return null; if (!files.length) return all[0];
      for (const w of all.slice(0, 4)) { const places = w.steps.filter(([what]) => what === 'at').map(([, how]) => how), only = places.length && w.steps.every(([what, how]) => what !== 'js' || !/\bput\(/.test(how));
        const near = only ? await ab('eval', `(${ROUND})(${JSON.stringify(places)})`).then(JSON.parse).catch(() => null) : null; if (near && !matters(files, near).length) return w; }
      return null; };
    /** the next beat of the mission that is open for which somebody waits */ const goesOn = async (all) => {
      if (!all.some((w) => missionOf(addressOf(w.page))?.url === missionOf(kept.url).url)) return null; const is = await ab('eval', `({ beats: one.run.beats.map((b) => b.id), now: one.run.beat.id, on: one.run.phase, made: (${MADE_OF})() })`).then(JSON.parse).catch(() => null);
      if (!is || is.on !== 'on' || old(is.made, await home()).length) return null; return all.map((w) => [w, beatFor(kept, w, is.beats, is.now)]).filter(([, k]) => k >= 0).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null; };
    while (busy.size || others().length || Date.now() - last < IDLE * 1000) {
      if (Date.now() > ends || changed()) break;
      if (readdirSync(temp).some((name) => /^nine-dragon-held-\d+\.json$/.test(name))) { last = Date.now(); await pause(1); continue; }   // (a quiet window is open: tools/quiet-window.mjs)
      const theirs = new Set(others().flatMap((l) => l.wishes)), some = queue(waiting().filter((w) => !busy.has(w.id) && !theirs.has(w.id) && !saved(w, [...pages].filter(([k]) => k !== n).map(([, l]) => l))), read(join(folder, 'first.json')), !n && turn % 2);
      if (opened && n >= most()) { opened = 0; bare = true; kept = null; pages.delete(n); await ab('close').catch(() => ''); continue; }
      const next = kept && kept.times < 8 && opened < 15 && roomy(holds(), open.size + others().length) ? missionOf(kept.url) ? await goesOn(some) : await fits(some.filter((w) => follows(kept, w))) : null; if (kept && !next) { kept = null; pages.delete(n); await ab('fresh'); continue; }
      if (!next && (!some.length || n >= most() || !helps(n - others().filter((l) => l.n < n).length /* (one that the run before still has does not count) */, some.length, n > 1 ? free() : 100, n > 1 ? holds() : 0, opened > 0) || (n > 1 && !opened && Date.now() - newest < 15_000))) {
        // (nobody asks: the page goes, so that it draws nothing, and after every fifteen the browser too, which gives its memory back)
        if (!bare && Date.now() - last > 3000) { bare = true; if (opened >= 15 || n > 1) { opened = 0; await ab('close').catch(() => ''); } }
        await pause(.4); continue;
      } bare = false; if (!opened) newest = Date.now(); if (next) opened++; else if (++opened > 15 || full()) { opened = 1; await ab('close').catch(() => ''); }
      if (some.some((w) => !/^https?:/.test(w.page)) && !(await home())) await shared(PORT);
      const round = rounds(next ? [next] : some)[0], began = Date.now(); if (round.wishes.some((w) => busy.has(w.id) || !existsSync(join(folder, `wish-${w.id}.json`)))) continue;   /* (taken, or no longer asked for, while this browser was closing) */ let shown = 0; going.add(n); turn++; for (const w of round.wishes) busy.add(w.id); pages.set(n, { url: round.url, view: round.view, who: whose(round.wishes[0]), times: next ? kept.times + 1 : 1, save: !!round.wishes[0].save }); at(round.wishes.map((w) => w.id)); const said = Object.fromEntries(round.wishes.map((w) => [w.id, []])), all = (line) => { for (const w of round.wishes) said[w.id].push(line); }; let his = false, ok = true;
      // (what goes on after the limit has no browser any more: `hers` refuses, and the one that slept is closed)
      cut = false; let late = false, bell; const limit = new Promise((_, no) => { bell = setTimeout(() => { late = true; no(new Error(`given up after ${MOST} s, so that others get their turn (${shown ? 'the page was open' : 'the page had not opened'}). Ask for one place and one look at a time; go and wait are in seconds`)); }, MOST * 1000); });
      const work = async (ab) => {
        await ab('set', 'viewport', round.view); await ab('errors', '--clear').catch(() => ''); if (!next) { await answered(round.url, 30); await ab('empty', round.url, round.wishes[0].save); await ab('open', round.url); }
        const mission = /\/one\/?\?/.test(round.url), from = Date.now();
        if (mission) { const is = await uncovered(ab, 60); if (is === 'no game' || is === 'covered') throw new Late(`the page had not uncovered itself after 60 s: ${await ab('eval', 'document.getElementById("wait")?.textContent||""').catch(() => '')}`); }
        if (next && missionOf(round.url)) { const at = missionOf(round.url).at; await begins(ab, at); }
        shown = Date.now();
        // (until 23 December a phone's window was only a narrow one, and every such picture showed the computer's looks. So the page itself is asked)
        if (windowOf(round.view).phone) { if (await ab('eval', "matchMedia('(pointer: coarse)').matches") !== 'true') throw new Error('this should be a phone, and the page does not take it for one'); all(`a phone: ${round.view}, fingers`); }
        all(next ? `in a page that is open already, ${kept.who === whose(round.wishes[0]) ? 'yours' : `${kept.who}'s, who only stood and looked there`} (alone=1 opens it anew): ${round.url}` : `open after ${((Date.now() - from) / 1000).toFixed(0)} s: ${round.url}`);
        // (a page that loaded itself anew stands at its start again: pictures of the wrong place were once called good. The hour it was opened tells)
        const born = await ab('eval', 'performance.timeOrigin'), meant = round.steps.some((s) => s.what === 'js' && /reload|location/.test(s.how)), same = async () => { if (!meant && await ab('eval', 'performance.timeOrigin') !== born) throw new Error('the page loaded itself anew between two steps, so what you set up in it is gone: no picture of that. Ask again; if it happens every time, look why the page does it'); };
        for (const s of round.steps) {
          if (Date.now() - from > 100_000) throw new Error('over 100 s: others wait. Ask for one place and one look at a time');
          const most = Math.max(0, 101 - (Date.now() - from) / 1000);   // (a wait of 1500, meant as ms, once kept a browser from everybody for 25 minutes)
          if (s.what === 'beat') await begins(ab, s.how); else if (s.what === 'look') await ab('eval', `(${LOOKS})(${JSON.stringify(s.how)})`); else if (s.what === 'at') said[s.for].push(JSON.parse(await ab('eval', `(${STANDS})(${JSON.stringify(s.how)})`))); else if (s.what === 'go') { if (mission) await ab('eval', `one.go(${s.how}).then(()=>1)`); else await pause(Math.min(s.how, most)); }
          else if (s.what === 'wait') await pause(Math.min(s.how, most)); else if (s.what === 'press') await ab('press', s.how);
          else if (s.what === 'js') said[s.for].push(await ab('eval', s.how));
          else {
            mkdirSync(dirname(s.how), { recursive: true });
            if (mission) { const is = await uncovered(ab, 60); if (is !== 'clear') said[s.for].push(is === 'dark' ? 'black here: the beat itself holds the picture dark' : `the page was still ${is} after 60 s`); }
            /* (Vite's notice of a mistake in anybody's file lay over whole pictures, 23 December) */ const note = JSON.parse(await ab('eval', `[...document.querySelectorAll('vite-error-overlay')].map((q)=>{const t=(q.shadowRoot?.textContent??'').replace(/\\s+/g,' ').trim().slice(0,300);q.remove();return t}).join(' | ')`)); if (note) said[s.for].push(`a file had a mistake while the page was open, so something may be missing in the picture: ${note}`);
            await same(); await ab('screenshot', s.how); await same().catch((e) => { rmSync(s.how, { force: true }); throw e; }); said[s.for].push(s.how);
          }
        }
      };
      try {
        const hers = (...what) => { if (late) throw new Error('given up'); return ab(...what); }, does = work(hers); does.catch(() => 0); await Promise.race([does, limit]);
      } catch (e) {
        // (on a full machine a page may need longer than that: such wishes come once more, behind the others)
        if (cut || (e instanceof Late && round.wishes.every((w) => !w.again))) { for (const w of round.wishes) if (alive(w.pid)) write(join(folder, `wish-${w.id}.json`), cut ? w : { ...w, at: Date.now(), again: true }); if (cut) { late = true; opened = 0; bare = true; kept = null; } for (const w of round.wishes) busy.delete(w.id); at([]); going.delete(n); pages.delete(n); if (!cut) await ab('fresh'); continue; }
        ok = false; /* (a page that came too late is the Mac's fault, not the script's) */ his = !(e instanceof Late); const why = String(e.stderr || e.message).trim().slice(0, 800); all(`failed: ${why}`);
        if (!late) { const last = await ab('console').catch(() => ''); if (last) all(`what the page said last:\n${last.trim().split('\n').slice(-8).join('\n').slice(-1000)}`); } if (late) { opened = 0; await ab('close').catch(() => ''); }
      } finally { clearTimeout(bell); }
      const faults = late ? '' : await ab('errors').catch(() => ''); if (faults) all(`faults of the page:\n${faults.slice(0, 1500)}`);
      if (ok || his) { let book = read(FAILED) ?? {}; for (const w of round.wishes) book = counted(book, w, ok, said[w.id].filter((l) => /^(failed|what the page|faults)/.test(l)).join('\n').slice(0, 1500)); try { write(FAILED, book); } catch { /* only a note */ } }
      for (const w of round.wishes) { rmSync(join(folder, `wish-${w.id}.json`), { force: true }); write(join(folder, `done-${w.id}.json`), { ok, said: said[w.id], shared: round.wishes.length }); busy.delete(w.id); }
      at([]); last = Date.now(); going.delete(n);
      try { appendFileSync(join(folder, 'costs.txt'), `${JSON.stringify({ at: new Date().toTimeString().slice(0, 8), n, who: whose(round.wishes[0]), url: round.url.slice(0, 120), view: round.view, open: ((shown || last) - began) / 1000, steps: shown ? (last - shown) / 1000 : 0, asked: round.steps.reduce((t, x) => t + (x.what === 'go' || x.what === 'wait' ? x.how : 0), 0), kept: !!next, stands: round.steps.some((x) => x.what === 'at'), other: !!next && kept.who !== whose(round.wishes[0]), shots: round.steps.filter((x) => x.what === 'shot').length, ok, waited: (began - round.wishes[0].at) / 1000, wait: some.length })}\n`); } catch { /* only a note */ }
      kept = { url: round.url, view: round.view, who: whose(round.wishes[0]), ok: ok && !faults && (round.wishes.length === 1 || round.plain), times: next ? kept.times + 1 : 1, opened: next ? kept.opened : began, save: !!round.wishes[0].save, clean: (!next || kept.clean) && round.wishes.every((w) => clean(w.steps)) };
    }
  } finally { clearInterval(gives); pages.delete(n); await ab('close').catch(() => ''); rmSync(laneOf(n), { force: true }); } };
  try { await Promise.all([0, 1, 2].map(lane)); /* (no fourth: with three the processor has nothing left, and a fourth only slowed them down. The lead, 23 December 04:50) */ renew(); } finally { clearInterval(look); if (!next && read(taker)?.pid === process.pid) rmSync(taker, { force: true }); }
  await next;
}

/** puts the wish down, sees to it that a run is under way, and waits for the pictures */
async function ask(words) {
  let wish; try { wish = wishOf(words); } catch (e) { console.error(`${e.message}\nusage: node tools/stills.mjs page='/one/?at=wreck' go=3 shot=/path/a.png   (more in the head of the file)`); process.exit(2); }
  mkdirSync(folder, { recursive: true });
  const no = refused(read(FAILED) ?? {}, wish); if (no) { console.error(no); process.exit(1); }
  /* (many wait, and what is on main will do: one of GitHub's machines. Whatever goes wrong there, it is taken here) */
  if (waiting().length > MANY) { const { thereOf, roomThere, drawsThere } = await import('./draw-there.mjs'), there = thereOf(wish, addressOf(wish.page), PORT);
    if (!wish.main) { if (!there.no) console.log(advice(words, partsOf(wish), openHere(partsOf(wish)), waiting().length)); }
    else if (there.no) { noteThere(wish, 'main=1', false, there.no); console.log(`(not for GitHub: ${there.no})`); } else try { if (await roomThere()) { console.log((await drawsThere(there)).join('\n')); noteThere(wish, 'main=1', true); process.exit(0); } noteThere(wish, 'main=1', false, 'no machine free'); console.log('(GitHub has no machine free for it now)'); } catch (e) { noteThere(wish, 'main=1', false, String(e.message)); console.log(`(taken here after all: ${String(e.stderr || e.message).trim().slice(0, 300)})`); } }
  const id = `${Date.now()}-${process.pid}`, mine = join(folder, `wish-${id}.json`), done = join(folder, `done-${id}.json`);
  const PLACES = join(folder, 'places.json'), { book, says } = twiceAt(read(PLACES) ?? [], wish); try { write(PLACES, book); } catch { /* only a note */ } if (says) console.log(says);
  write(mine, { ...wish, id, at: Date.now(), pid: process.pid });
  for (const w of crowd(waiting(), { ...wish, id }, new Set(others().flatMap((l) => l.wishes)))) { const its = w.steps.find(([what]) => what === 'shot')[1]; rmSync(join(folder, `wish-${w.id}.json`), { force: true });
    write(join(folder, `done-${w.id}.json`), { ok: false, said: ['Not taken: a newer wish of yours came, and at most two of one helper wait. It took the place of this one, your oldest. Put several views into one wish (look=, at=, beat=).'], shared: 1 }); console.log(`(Two of yours were waiting already: this one takes the place of the oldest, for ${its})`); }
  const drop = () => rmSync(mine, { force: true });
  process.on('exit', drop); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130));
  let told = 0, tries = 0;
  for (;;) {
    const is = read(done); if (is) { rmSync(done, { force: true }); if (wish.steps.some(([what, how]) => what === 'js' && /\bput\(/.test(how)) && !wish.steps.some(([what]) => what === 'at')) console.log('(at=<place> puts him there and waits by itself until all stands: usually 10 to 20 s quicker, and it can share an open page. See the head of tools/stills.mjs)'); console.log(is.said.join('\n') + (is.shared > 1 ? `\n(one opening of the page for ${is.shared} wishes)` : '')); process.exit(is.ok ? 0 : 1); }
    const now = read(taker);
    if (!now || !alive(now.pid)) {
      if (tries >= 3) { console.error('Three runs ended without taking this picture.'); process.exit(1); }
      // (only one starts the run: the file is made whole or not at all)
      rmSync(taker, { force: true });
      try { writeFileSync(taker, JSON.stringify({ pid: process.pid }), { flag: 'wx' }); } catch { await pause(1); continue; }
      tries++; const from = process.env.STILLS_DIR ? '' : await home(), base = from && existsSync(join(from, 'tools/stills.mjs')) ? from : ROOT, run = /* (not through the timing lock: a run that stays would keep every timing out) */ spawn('/usr/bin/python3', ['-I', join(base, 'tools/ship/room.py'), 'run', '--gb', '6', '--kind', 'pages', '--what', 'stills for everybody, kept open', '--', process.execPath, join(base, 'tools/stills.mjs'), '--take'], { cwd: base, stdio: 'ignore', detached: true, env: { ...process.env, L16: undefined, ROOM_PLACE: undefined, AGENT_BROWSER_IDLE_TIMEOUT_MS: '1200000' } });
      write(taker, { pid: run.pid }); run.unref();
    }
    if (Date.now() - told > 60_000) { told = Date.now(); const now = read(taker); console.log(now?.in ? 'The run is at it.' : `Waiting for its place in the line: ${waiting().length} wishes so far. No need to start anything else.`); }
    await pause(1);
  }
}

if (import.meta.main) await (process.argv[2] === '--take' ? take().then(() => process.exit(0)) : ask(process.argv.slice(2)));
