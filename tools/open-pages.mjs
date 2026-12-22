// Open every built page in a real browser. The publish job runs this last, on the very folder that is
// uploaded, so a page that throws, misses a file or stays blank is never published.
//
//   node tools/open-pages.mjs dist-site/next              every page in the folder
//   node tools/open-pages.mjs dist-next walk climb        only these
//   node tools/open-pages.mjs https://raynos.github.io/nine-dragon-clean-room/next/ . looks zone    pages online
//   node tools/open-pages.mjs dist-site/next --unless-online https://raynos.github.io/nine-dragon-clean-room/next/
//                          skips a page that is online already, byte for byte. Its html names its scripts
//                          and pictures by what is in them, so the same html is the same page
//   ... --list 16          opens nothing: prints the pages it would open as JSON, in 16 groups at most, so
//                          that each can go to a machine of its own
//
// It needs Chrome, and nothing else. CHROME=/path/to/chrome picks another one.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, relative, resolve } from 'node:path';

const PATIENCE = Number(process.env.PATIENCE ?? 180_000), AT_ONCE = 3;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const rest = (ms) => new Promise((done) => setTimeout(done, ms));

const words = process.argv.slice(2), at = words.indexOf('--unless-online');
const live = at < 0 ? null : words.splice(at, 2)[1].replace(/\/?$/, '/');
const cut = words.indexOf('--list'), groups = cut < 0 ? 0 : Number(words.splice(cut, 2)[1]);
const [where, ...only] = words;
if (!where) { console.error('usage: node tools/open-pages.mjs <folder or address> [page ...]'); process.exit(2); }
const online = /^https?:/.test(where);
const pages = only.length ? only.map((page) => page.replace(/^\.?\/?$/, '')) : online ? [''] : readdirSync(where, { recursive: true })
  .filter((file) => /(^|[\\/])index\.html$/.test(file)).map((file) => relative('.', join(file, '..')).replaceAll('\\', '/')).sort();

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
  const child = spawn(chrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio',
    '--hide-scrollbars', '--window-size=480,270', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage',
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

async function open({ send, listeners }, address) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const tab = (method, params) => send(method, params, sessionId);
  const wrong = [], site = new URL(address).origin, asked = new Map();
  let loaded = false;
  const listen = ({ method, params, sessionId: from }) => {
    if (from !== sessionId) return;
    if (method === 'Page.loadEventFired') loaded = true;
    if (method === 'Runtime.exceptionThrown') wrong.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') wrong.push(params.args.map((arg) => arg.value ?? arg.description).join(' '));
    if (method === 'Network.requestWillBeSent') asked.set(params.requestId, params.request.url);
    if (method === 'Network.responseReceived' && params.response.status >= 400 && params.response.url.startsWith(site) && !params.response.url.endsWith('/favicon.ico')) wrong.push(`${params.response.status} for ${params.response.url}`);
    if (method === 'Network.loadingFailed' && !params.canceled && asked.get(params.requestId)?.startsWith(site)) wrong.push(`${params.errorText} for ${asked.get(params.requestId)}`);
  };
  listeners.add(listen);
  const started = Date.now();
  let seen = 0, enough = 0;
  try {
    for (const domain of ['Page', 'Runtime', 'Network']) await tab(`${domain}.enable`);
    await tab('Page.navigate', { url: address });
    while (!wrong.length && Date.now() - started < PATIENCE) {
      await rest(500);
      if (!loaded) continue;
      // A drawn scene has far more colours than a line that says "Loading".
      enough = (await tab('Runtime.evaluate', { expression: 'document.querySelector("canvas") ? 300 : 12', returnByValue: true })).result.value;
      const { data } = await tab('Page.captureScreenshot', { format: 'png' });
      const { targetId: blank } = await send('Target.createTarget', { url: 'about:blank' });
      const counter = (await send('Target.attachToTarget', { targetId: blank, flatten: true })).sessionId;
      seen = (await send('Runtime.evaluate', { expression: `(${colours})("${data}")`, awaitPromise: true, returnByValue: true }, counter)).result.value ?? 0;
      await send('Target.closeTarget', { targetId: blank });
      // Drawn. Give it a moment more to go wrong.
      if (seen >= enough) { await rest(2000); break; }
    }
    if (!wrong.length && seen < enough) wrong.push(loaded ? `nothing to see after ${PATIENCE / 1000} s: ${seen} colours, and a drawn page has ${enough}` : 'never finished loading');
  } finally {
    listeners.delete(listen);
    await send('Target.closeTarget', { targetId });
  }
  return { wrong, seen, seconds: (Date.now() - started) / 1000 };
}

/** Is this very page online already? It was opened before it went there. */
async function isOnline(page) {
  if (!live) return false;
  const answer = await fetch(`${live}${page && `${page}/`}index.html`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) }).catch(() => null);
  return Boolean(answer?.ok) && await answer.text() === readFileSync(join(where, page, 'index.html'), 'utf8');
}

if (groups) {
  const same = await Promise.all(pages.map(isOnline)), list = pages.filter((_, i) => !same[i]).map((page) => page || '.');
  console.log(JSON.stringify(Array.from({ length: Math.min(groups, list.length) }, (_, group) => list.filter((_, i) => i % groups === group).join(' '))));
  process.exit(pages.length ? 0 : 1);
}

const server = online ? null : await serve(where);
const base = online ? where.replace(/\/?$/, '/') : `http://127.0.0.1:${server.address().port}/`;
const browser = await launch();
const queue = [...pages];
let broken = 0;
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let page = queue.shift(); page !== undefined; page = queue.shift()) {
    if (await isOnline(page)) { console.log(`online ${page || '(front page)'}, the same`); continue; }
    const { wrong, seen, seconds } = await open(browser, `${base}${page && `${page}/`}`);
    if (wrong.length) broken++;
    console.log(`${wrong.length ? 'BROKEN' : 'opens '} ${page || '(front page)'}, ${seconds.toFixed(1)} s, ${seen} colours`);
    for (const line of new Set(wrong.slice(0, 6))) console.log(`    ${String(line).slice(0, 400).replaceAll('\n', '\n    ')}`);
  }
}));
await browser.close();
server?.close();
server?.closeAllConnections();
console.log(broken ? `${broken} of ${pages.length} pages are broken.` : `All ${pages.length} pages open.`);
process.exitCode = broken || !pages.length ? 1 : 0;
