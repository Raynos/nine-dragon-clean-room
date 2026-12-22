// Open every built page in a real browser. The publish job runs this last, on the very folder that is
// uploaded, so a page that throws, misses a file or stays blank is never published.
//
//   node tools/open-pages.mjs dist-site/next              every page in the folder
//   node tools/open-pages.mjs dist-next walk climb        only these
//   node tools/open-pages.mjs dist-site . 'next/*'        the front page of the whole site, which is the game, and every page below next/
//   node tools/open-pages.mjs https://raynos.github.io/nine-dragon-clean-room/next/ . looks zone    pages online
//   node tools/open-pages.mjs dist-site/next --unless-online https://raynos.github.io/nine-dragon-clean-room/next/
//                          skips a page that is online already, byte for byte. Its html names its scripts
//                          and pictures by what is in them, so the same html is the same page
//   ... --fingers          opens each as a phone, on its side and upright, and asks of every button whether a
//                          finger at its middle reaches it, and of the thumb's buttons and stick whether
//                          the thumb layer hears them. Then it presses the first button and asks again
//   ... --size 1280x720    opens each on a screen of that size. Narrower than 600, it is a phone with fingers
//   ... --list 16          opens nothing: prints the pages it would open as JSON, in 16 groups at most, so
//                          that each can go to a machine of its own
//
// It needs Chrome, and nothing else. CHROME=/path/to/chrome picks another one.
// It draws without a graphics card, as the publish job must. ANGLE=metal uses a Mac's, and is far quicker.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, relative, resolve } from 'node:path';

const PATIENCE = Number(process.env.PATIENCE ?? 180_000), TABS = 3, SILENCE = Math.max(PATIENCE, 60_000), STILL = 60_000;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const rest = (ms) => new Promise((done) => setTimeout(done, ms));

const words = process.argv.slice(2), at = words.indexOf('--unless-online');
const live = at < 0 ? null : words.splice(at, 2)[1].replace(/\/?$/, '/');
const hand = words.indexOf('--fingers'), fingers = hand >= 0 && Boolean(words.splice(hand, 1));
const sized = words.indexOf('--size'), size = sized < 0 ? null : words.splice(sized, 2)[1].split('x').map(Number);
const cut = words.indexOf('--list'), groups = cut < 0 ? 0 : Number(words.splice(cut, 2)[1]);
const [where, ...only] = words;
if (!where) { console.error('usage: node tools/open-pages.mjs <folder or address> [page ...]'); process.exit(2); }
const online = /^https?:/.test(where);
const below = (folder) => readdirSync(join(where, folder), { recursive: true }).filter((file) => /(^|[\\/])index\.html$/.test(file)).map((file) => relative('.', join(folder, file, '..')).replaceAll('\\', '/')).sort();
const pages = only.length ? only.flatMap((page) => (page.endsWith('/*') ? below(page.slice(0, -2)) : [page.replace(/^\.?\/?$/, '').replace(/^([^?#]*)\/$/, '$1')])) : online ? [''] : below('.');
/** The name a page goes by in the two lists below: without its next/, and the front page of the whole site is the game, `one`. */
const whole = online ? !/\/next\/?$/.test(where) : existsSync(join(where, 'next'));
const called = (page) => (whole && /^\.?$/.test(page) ? 'one' : page.replace(/^next(\/|$)/, ''));

function serve(folder) {
  const root = resolve(folder);
  const server = createServer((ask, answer) => {
    let file = join(root, normalize(decodeURIComponent(new URL(ask.url, 'http://x').pathname)));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file.startsWith(root) || !existsSync(file)) { answer.writeHead(404).end(); return; }
    answer.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': statSync(file).size });
    createReadStream(file).pipe(answer);
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

function chrome() {
  const found = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((path) => path && existsSync(path));
  if (!found) throw new Error('No Chrome on this machine. Say where it is with CHROME=...');
  return found;
}

/** Chrome, spoken to over its own debugging line. */
async function launch() {
  const profile = mkdtempSync(join(tmpdir(), 'open-pages-'));
  const child = spawn(chrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', '--use-mock-keychain', '--password-store=basic',
    '--hide-scrollbars', '--window-size=480,270', `--use-angle=${process.env.ANGLE ?? 'swiftshader'}`, '--enable-unsafe-swiftshader', '--disable-dev-shm-usage',
    ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  // If this tool is killed, its Chrome must not go on drawing for ever.
  const guard = spawn('/bin/sh', ['-c', 'while kill -0 $1 2>/dev/null; do sleep 2; done; kill $2; sleep 2; rm -rf "$3"', 'guard', process.pid, child.pid, profile], { detached: true, stdio: 'ignore' });
  guard.unref();
  const address = await new Promise((done, fail) => {
    let said = '';
    child.stderr.on('data', (data) => { said += data; const at = said.match(/listening on (ws:\S+)/); if (at) done(at[1]); });
    child.on('close', () => fail(new Error(`Chrome did not start.\n${said.slice(-800)}`)));
  });
  const line = new WebSocket(address), waiting = new Map(), listeners = new Set();
  await new Promise((done, fail) => { line.onopen = done; line.onerror = fail; });
  let next = 0;
  line.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { done, fail } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) fail(new Error(message.error.message)); else done(message.result);
    } else for (const listener of listeners) listener(message);
  };
  const send = (method, params = {}, sessionId = undefined) => new Promise((done, fail) => {
    waiting.set(++next, { done, fail });
    line.send(JSON.stringify({ id: next, method, params, sessionId }));
  });
  const close = async () => {
    const gone = new Promise((done) => child.on('close', done));
    guard.kill();
    child.kill();
    await gone;
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  };
  return { send, listeners, close };
}

/** How many colours the page shows, and whether its canvas has been drawn on. Runs in a blank tab. */
const colours = async (picture) => {
  const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${picture}`)).blob());
  const canvas = new OffscreenCanvas(image.width, image.height), draw = canvas.getContext('2d');
  draw.drawImage(image, 0, 0);
  const seen = new Set(), dots = new Uint32Array(draw.getImageData(0, 0, image.width, image.height).data.buffer);
  for (const dot of dots) seen.add(dot);
  return seen.size;
};

/** Which buttons a finger does not reach. Runs in the page. */
const outOfReach = (thumbs) => {
  const name = (el) => el ? `${el.tagName.toLowerCase()}${el.id && `#${el.id}`}${typeof el.className === 'string' && el.className.trim() && `.${el.className.trim().replace(/\s+/g, '.')}`}` : 'nothing';
  const seen = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.getBoundingClientRect().width > 0;
  const scrolls = (el) => {
    for (let up = el.parentElement; up; up = up.parentElement) if (up.scrollHeight > up.clientHeight + 1 || up.scrollWidth > up.clientWidth + 1) {
      const { overflowX, overflowY } = getComputedStyle(up), all = up === document.documentElement;
      if (/auto|scroll/.test(overflowX + overflowY) || (all && !/hidden|clip/.test(overflowX + overflowY + getComputedStyle(document.body).overflowY))) return true;
    }
    return false;
  };
  const faults = [], shape = innerWidth > innerHeight ? 'on its side' : 'upright', layer = document.getElementById('touch');
  let asked = 0;
  for (const el of document.querySelectorAll('button, select, input, textarea, summary, a[href], [role=button]')) {
    // (one that is off for now is asked too: it lies there when it is on)
    if (!seen(el) || layer?.contains(el) || getComputedStyle(el).pointerEvents === 'none') continue;
    asked++;
    if (scrolls(el)) el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    // (a link that runs over two lines has its middle beside itself)
    const all = el.getBoundingClientRect(), box = el.getClientRects().length > 1 ? el.getClientRects()[0] : all, x = box.left + box.width / 2, y = box.top + box.height / 2;
    const says = `${shape}: "${(el.getAttribute('aria-label') || el.innerText || el.id || name(el)).trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
    if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) { faults.push(`${says} runs off the screen`); continue; }
    const hit = document.elementFromPoint(x, y);
    if (!hit || !(el.contains(hit) || hit.closest('label')?.control === el)) faults.push(`${says} is under ${name(hit)}`);
  }
  if (thumbs && layer && seen(layer)) for (const el of layer.querySelectorAll('.button, .knob')) {
    if (!seen(el)) continue;
    asked++;
    const box = el.getBoundingClientRect(), hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    if (!layer.contains(hit)) faults.push(`${shape}: the thumb's ${el.getAttribute('aria-label') ?? 'stick'} is under ${name(hit)}`);
  }
  return { asked, faults };
};
const SHAPES = [[844, 390], [390, 844]];

async function reach(tab) {
  const faults = [], look = async (thumbs) => { const { result, exceptionDetails } = await tab('Runtime.evaluate', { expression: `(${outOfReach})(${thumbs})`, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description); asked += result.value.asked; faults.push(...result.value.faults); };
  let asked = 0;
  const both = async (thumbs) => { for (const shape of SHAPES) { await turn(tab, shape); await rest(1500); await look(thumbs); } };
  await both(true);
  // What only comes once something is under way (a scene's own button) is asked too.
  const first = (await tab('Runtime.evaluate', { returnByValue: true, expression: `(() => { for (const el of document.querySelectorAll('button')) { const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    if (!el.disabled && el.contains(document.elementFromPoint(x, y))) return { x, y }; } return null; })()` })).result.value;
  if (first) {
    await tab('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] });
    await tab('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await rest(2500);
    // (a list he has just opened may lie on the thumb's buttons)
    await both(false);
  }
  return { asked, faults };
}
// (half the dots: nobody looks at it, and a machine without a graphics card has to draw it)
const turn = (tab, [width, height]) => tab('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 0.5, mobile: true });

/** The most a page may download until it is drawn (MB). Files that come later, in play, are not in it. */
const MOST_MB = { one: 60 };

async function open({ send, listeners }, address) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  // (a page that is busy for ever answers nothing: that is a fault of its own, and the next page is not to wait for it)
  const tab = (method, params) => {
    let bell;
    return Promise.race([send(method, params, sessionId), new Promise((_, fail) => { bell = setTimeout(() => fail(new Error(`no answer to ${method} in ${SILENCE / 1000} s`)), SILENCE); })]).finally(() => clearTimeout(bell));
  };
  const wrong = [], site = new URL(address).origin, asked = new Map();
  let loaded = false, bytes = 0;
  const listen = ({ method, params, sessionId: from }) => {
    if (from !== sessionId) return;
    if (method === 'Page.loadEventFired') loaded = true;
    if (method === 'Runtime.exceptionThrown') wrong.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') wrong.push(params.args.map((arg) => arg.value ?? arg.description).join(' '));
    if (method === 'Network.loadingFinished') bytes += params.encodedDataLength;
    if (method === 'Network.requestWillBeSent') asked.set(params.requestId, params.request.url);
    if (method === 'Network.responseReceived' && params.response.status >= 400 && params.response.url.startsWith(site) && !params.response.url.endsWith('/favicon.ico')) wrong.push(`${params.response.status} for ${params.response.url}`);
    if (method === 'Network.loadingFailed' && !params.canceled && asked.get(params.requestId)?.startsWith(site)) wrong.push(`${params.errorText} for ${asked.get(params.requestId)}`);
  };
  listeners.add(listen);
  const started = Date.now();
  let seen = 0, enough = 0, buttons = 0, still = false, drawn = 0;
  const page = called(address.slice(base.length).replace(/[?#].*$/, '').replace(/\/$/, ''));
  try {
    for (const domain of ['Page', 'Runtime', 'Network']) await tab(`${domain}.enable`);
    if (fingers) { await turn(tab, SHAPES[0]); await tab('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); }
    if (size) { await tab('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: size[0] < 600 }); await tab('Emulation.setTouchEmulationEnabled', { enabled: size[0] < 600, maxTouchPoints: 5 }); }
    await tab('Page.navigate', { url: address });
    while (!wrong.length && Date.now() - started < PATIENCE) {
      await rest(500);
      if (!loaded) continue;
      // A drawn scene has far more colours than a line that says "Loading".
      enough = (await tab('Runtime.evaluate', { expression: 'document.querySelector("canvas") ? 300 : 12', returnByValue: true })).result.value;
      // (behind the tab that counted the last picture's colours it would get no more frames, and no picture)
      if (fingers) await tab('Page.bringToFront');
      const { data } = await tab('Page.captureScreenshot', { format: 'png' });
      const { targetId: blank } = await send('Target.createTarget', { url: 'about:blank' });
      const counter = (await send('Target.attachToTarget', { targetId: blank, flatten: true })).sessionId;
      seen = (await send('Runtime.evaluate', { expression: `(${colours})("${data}")`, awaitPromise: true, returnByValue: true }, counter)).result.value ?? 0;
      await send('Target.closeTarget', { targetId: blank });
      // (a page may show a still, or a word on black, until its first real picture: it says so itself with <html data-shown="no">, and "yes" from then on.
      // Without a graphics chip that takes minutes, and holds back all of publishing: there the still will do)
      still = (await tab('Runtime.evaluate', { expression: 'document.documentElement.dataset.shown === "no"', returnByValue: true })).result.value;
      if (still && !process.env.CI && Date.now() - started < STILL) continue;
      // Drawn. Give it a moment more to go wrong.
      if (seen >= enough) { drawn = Date.now(); await rest(2000); break; }
    }
    if (bytes / 1e6 > (MOST_MB[page] ?? Infinity)) wrong.push(`it downloads ${(bytes / 1e6).toFixed(1)} MB, more than ${MOST_MB[page]}`);
    if (!wrong.length && seen < enough) wrong.push(loaded ? `nothing to see after ${PATIENCE / 1000} s: ${seen} colours, and a drawn page has ${enough}` : 'never finished loading');
    if (fingers && !wrong.length) { const found = await reach(tab); buttons = found.asked; wrong.push(...new Set(found.faults)); }
  } catch (error) {
    wrong.push(error.message);
  } finally {
    listeners.delete(listen);
    await send('Target.closeTarget', { targetId });
  }
  return { wrong, seen, asked: buttons, megabytes: bytes / 1e6, still, seconds: ((drawn || Date.now()) - started) / 1000 };
}

/** Is this very page online already? It was opened before it went there. */
async function isOnline(page) {
  if (!live) return false;
  const answer = await fetch(`${live}${page && `${page}/`}index.html`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) }).catch(() => null);
  return Boolean(answer?.ok) && await answer.text() === readFileSync(join(where, page, 'index.html'), 'utf8');
}

/** Seconds the slow pages take to open on GitHub's machines, which draw without a graphics chip. The others take about 5.
 *  (Measured on 22 December, except `cable`: beside three others it gave no picture in 180 s, and that held back all of publishing. 300 gives it a machine to itself.) */
const SLOW = { cable: 300, film: 200, crowd: 170, city: 55, one: 110, kit: 107, cloth: 105, people: 91, car: 86, bout: 79, drains: 78, parts: 78, faces: 75, rides: 72, home: 70, climb: 64, fall: 62, moves: 61, train: 61, heavy: 58,
  light: 53, 'film/first-frame': 52, water: 46, duel: 45, moving: 45, shows: 45, walk: 39, props: 37, guards: 36, yard: 34, draws: 30, screens: 29, news: 27, side: 26 };
/** The pages shared out over so many machines, the slowest first and each to the machine with the least to do: the last one done holds back all of publishing. */
function shareOut(list, machines) {
  const all = Array.from({ length: Math.min(machines, list.length) }, () => ({ secs: 0, pages: [] })), secs = (page) => SLOW[called(page)] ?? 5;
  for (const page of [...list].sort((a, b) => secs(b) - secs(a))) { const least = all.reduce((a, b) => (b.secs < a.secs ? b : a)); least.pages.push(page); least.secs += secs(page); }
  return all.map((one) => one.pages.join(' '));
}

if (groups) {
  const same = await Promise.all(pages.map(isOnline)), list = pages.filter((_, i) => !same[i]).map((page) => page || '.');
  console.log(JSON.stringify(shareOut(list, groups)));
  process.exit(pages.length ? 0 : 1);
}

const server = online ? null : await serve(where);
const base = online ? where.replace(/\/?$/, '/') : `http://127.0.0.1:${server.address().port}/`;
const browser = await launch();
const queue = [...pages];
let broken = 0;
await Promise.all(Array.from({ length: fingers ? 1 : TABS }, async () => {
  for (let page = queue.shift(); page !== undefined; page = queue.shift()) {
    if (await isOnline(page)) { console.log(`online ${page || '(front page)'}, the same`); continue; }
    const { wrong, seen, asked, megabytes, seconds, still } = await open(browser, `${base}${!page || /[?#]/.test(page) ? page : `${page}/`}`);
    if (wrong.length) broken++;
    console.log(`${wrong.length ? 'BROKEN' : 'opens '} ${page || '(front page)'}, ${seconds.toFixed(1)} s, ${megabytes.toFixed(1)} MB, ${seen} colours${still ? ', only its still picture so far' : ''}${fingers ? `, ${asked} times asked` : ''}`);
    for (const line of new Set(wrong.slice(0, fingers ? 40 : 6))) console.log(`    ${String(line).slice(0, 400).replaceAll('\n', '\n    ')}`);
  }
}));
await browser.close();
server?.close();
server?.closeAllConnections();
console.log(broken ? `${broken} of ${pages.length} pages are broken.` : `All ${pages.length} pages open.`);
process.exitCode = broken || !pages.length ? 1 : 0;
