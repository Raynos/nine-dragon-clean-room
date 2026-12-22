// Open pages in Firefox and in WebKit, the engine of Safari, and say what a player would see there (row B0b).
//
//   node tools/engines.mjs climb yard foes race walk drains      pages online, in both
//   node tools/engines.mjs --only firefox climb
//   node tools/engines.mjs --only chromium home                  the same measure in Chrome, to hold the other two against
//   node tools/engines.mjs --at http://127.0.0.1:47329/ climb    pages of a server here
//   node tools/engines.mjs --only firefox --bare climb           as on a machine that cannot draw at all: is he told so?
//                                                                (Firefox only: WebKit has no such switch)
//   ... --out <folder>                                           keeps a picture of each, before and after he walks
//
// A page is good when it draws within a minute, says no error, and the picture changes while W is held. (A page where
// nobody walks is then named for that alone: look at its picture.) Browsers that a
// program drives are silent. These are Playwright's own builds, not the Safari of a Mac: that one needs a setting only
// its owner can switch on, so a page that is good here can still fail there. Ends with 1 when a page is not good.
//
// WebKit needs a Mac somebody is signed in to on screen: in a shell in the background it waits for ever. There
// .github/workflows/engines.yml runs it on a Mac of GitHub's.
//
// It needs playwright-core and its two browsers. PLAYWRIGHT_PATH names another folder that has it. In the line for memory:
//   python3 tools/ship/room.py run --gb 3 --kind pages -- node tools/engines.mjs climb
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const words = process.argv.slice(2), take = (name, or) => { const at = words.indexOf(name); return at < 0 ? or : words.splice(at, 2)[1]; };
const base = take('--at', 'https://raynos.github.io/nine-dragon-clean-room/next/').replace(/\/?$/, '/'), out = take('--out', ''), only = take('--only', ''), at = words.indexOf('--bare'), bare = at >= 0 && Boolean(words.splice(at, 1));
const PATIENCE = Number(process.env.PATIENCE ?? 60_000);
const rest = (ms) => new Promise((done) => setTimeout(done, ms));
const home = [process.env.PLAYWRIGHT_PATH, join(homedir(), '.cache/nine-dragon-tools/browsers/npm/node_modules/playwright-core')].find((path) => path && existsSync(path));
if (!home || !words.length) { console.error(home ? 'usage: node tools/engines.mjs [--only firefox|webkit|chromium] [--at address] [--out folder] <page ...>' : 'No playwright-core here. Say where it is with PLAYWRIGHT_PATH=...'); process.exit(2); }
const kinds = createRequire(import.meta.url)(resolve(home));
if (out) mkdirSync(out, { recursive: true });

/** How many colours a picture has, and how much of it differs from the one before. Runs in a blank page. */
const compare = async ([now, before]) => {
  const dots = async (data) => {
    const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
    const draw = canvas.getContext('2d'); draw.drawImage(image, 0, 0);
    return draw.getImageData(0, 0, image.width, image.height).data;
  };
  const a = await dots(now), b = before ? await dots(before) : null, seen = new Set();
  let other = 0;
  for (let i = 0; i < a.length; i += 4) {
    seen.add((a[i] << 16) | (a[i + 1] << 8) | a[i + 2]);
    if (b && Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) other++;
  }
  return { colours: seen.size, other: other / (a.length / 4) };
};

/** On a machine that cannot draw: is he told so in one plain sentence that fits his screen, with the technical words folded under it? */
async function told(browser, name, page) {
  let bad = 0;
  for (const [screen, width, height] of [['desktop', 1280, 720], ['phone', 390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height } }), tab = await context.newPage(); let wrong = '', words = '';
    try {
      await tab.goto(base + page + (page.includes('?') || page.endsWith('/') ? '' : '/'), { waitUntil: 'load', timeout: PATIENCE });
      await tab.waitForSelector('#cannot-draw', { timeout: PATIENCE }); await rest(3000);
      const seen = await tab.evaluate(() => {
        const over = document.getElementById('cannot-draw'), p = over.querySelector('p'), at = p.getBoundingClientRect(), top = document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2);
        return { says: p.textContent, onTop: top === p, fits: at.left >= 0 && at.right <= innerWidth && at.top >= 0 && at.bottom <= innerHeight, size: parseFloat(getComputedStyle(p).fontSize), folded: !over.querySelector('details').open };
      });
      if (out) writeFileSync(join(out, `${name}-${page.replaceAll('/', '-')}-told-${screen}.png`), await tab.screenshot());
      await tab.click('#cannot-draw summary'); words = await tab.innerText('#cannot-draw pre');
      if (out) writeFileSync(join(out, `${name}-${page.replaceAll('/', '-')}-told-${screen}-open.png`), await tab.screenshot());
      wrong = !seen.says.startsWith("This browser can't draw 3D here.") ? `it says "${seen.says}"` : !seen.onTop ? 'something lies over the sentence' : !seen.fits ? 'the sentence runs off the screen' : seen.size < 16 ? `the letters are ${seen.size} px` : !seen.folded ? 'the technical words are not folded' : !words.trim() ? 'no technical words under it' : '';
    } catch (error) { wrong = String(error.message).slice(0, 300); }
    await context.close().catch(() => {}); if (wrong) bad++;
    console.log(`${wrong ? 'NOT GOOD' : 'good'}  ${name}  ${page}, cannot draw, ${screen}: ${wrong || 'he is told so in one sentence'}${words ? `\n    (folded under it: ${words.trim().replace(/\s+/g, ' ').slice(0, 260)})` : ''}`);
  }
  return bad;
}

async function look(browser, name, page) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), tab = await context.newPage(), blank = await context.newPage();
  const wrong = new Set(), notes = [], site = new URL(base).origin, started = Date.now();
  tab.on('pageerror', (error) => wrong.add(String(error.stack || error).slice(0, 500)));
  tab.on('crash', () => wrong.add('the page crashed'));
  tab.on('console', (line) => { if (line.type() === 'error') wrong.add(line.text().slice(0, 500)); else if (/webgpu is not|webgl2? is not/i.test(line.text())) notes.push(line.text().slice(0, 200)); });
  tab.on('response', (answer) => { if (answer.status() >= 400 && answer.url().startsWith(site) && !answer.url().endsWith('/favicon.ico')) wrong.add(`${answer.status()} for ${answer.url()}`); });
  const shoot = async (when) => { const png = await tab.screenshot({ timeout: PATIENCE }); if (out) writeFileSync(join(out, `${name}-${page.replaceAll('/', '-')}-${when}.png`), png); return png.toString('base64'); };
  let first = { colours: 0, other: 0 }, drawn = 0, came = '', walked = 1, scene = true, has = '', text = '';
  try {
    await tab.goto(base + page + (page.includes('?') || page.endsWith('/') ? '' : '/'), { waitUntil: 'load', timeout: PATIENCE });
    has = await tab.evaluate(async () => `${navigator.gpu && await navigator.gpu.requestAdapter().catch(() => null) ? 'WebGPU' : 'no WebGPU'}, ${document.createElement('canvas').getContext('webgl2') ? 'WebGL2' : 'no WebGL2'}`);
    let before = '';
    while (Date.now() - started < PATIENCE) {
      before = await shoot('starts'); first = await blank.evaluate(compare, [before, '']);
      // (a drawn scene has far more colours than a line that says "Loading"; a page of words has few)
      scene = await tab.evaluate(() => !!document.querySelector('canvas'));
      if (first.colours >= (scene ? 300 : 12)) { drawn = (Date.now() - started) / 1000; break; }
      await rest(1000);
    }
    // (what it had fetched by then, and when the last of it came: the rest of the wait is the page's own work and its shaders)
    came = await tab.evaluate(() => { const all = performance.getEntriesByType('resource'); return `${all.length} files, ${(all.reduce((sum, one) => sum + one.encodedBodySize, 0) / 1e6).toFixed(1)} MB, the last after ${(Math.max(0, ...all.map((one) => one.responseEnd)) / 1000).toFixed(1)} s`; });
    if (drawn && scene) {
      // (what moves by itself, a crowd or rain, is not his walk: it is measured first, over the same time, until it is calm)
      let alone = before, byItself = 1;
      for (let i = 0; i < 8 && byItself > 0.02; i++) {
        await rest(2000); const next = await shoot('starts'), moved = (await blank.evaluate(compare, [next, alone])).other;
        alone = next; byItself = i ? Math.min(byItself, moved) : 1;
      }
      await tab.keyboard.down('KeyW'); await rest(2000); const after = await shoot('walks'); await tab.keyboard.up('KeyW');
      walked = (await blank.evaluate(compare, [after, alone])).other - byItself;
    }
    text = (await tab.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').trim().slice(0, 200);
  } catch (error) { wrong.add(String(error.message).slice(0, 500)); }
  await context.close().catch(() => {});
  if (!drawn) wrong.add(`nothing drawn after ${PATIENCE / 1000} s: ${first.colours} colours. What it says: "${text}"`);
  else if (walked < 0.02) wrong.add(`the picture hardly changes while W is held (${(walked * 100).toFixed(1)}% more than by itself)`);
  console.log(`${wrong.size ? 'NOT GOOD' : 'good'}  ${name}  ${page}: ${has}${drawn ? `, drawn after ${drawn.toFixed(1)} s (${came}), ${first.colours} colours${scene ? `, W changes ${(walked * 100).toFixed(0)}%` : ', a page of words'}` : ''}`);
  for (const line of [...wrong].slice(0, 6)) console.log(`    ${line.replaceAll('\n', '\n    ')}`);
  for (const line of [...new Set(notes)].slice(0, 2)) console.log(`    (it said: ${line})`);
  return wrong.size;
}

// Firefox makes a folder in the Library of whoever starts it, and where it may not, it ends at once. It gets one of its own.
const own = mkdtempSync(join(tmpdir(), 'engines-'));
for (const folder of ['Library/Application Support', 'Library/Caches']) mkdirSync(join(own, folder), { recursive: true });
process.on('exit', () => { try { rmSync(own, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Firefox still writes in it: the system clears it */ } });
let bad = 0;
for (const name of ['firefox', 'webkit', 'chromium']) {
  if (only ? only !== name : name === 'chromium') continue;
  let browser;
  // (sound off for whoever sleeps beside it, should a page not know that it is driven)
  try { browser = await kinds[name].launch({ timeout: 60_000, ...(name === 'firefox' ? { env: { ...process.env, HOME: own, CFFIXED_USER_HOME: own }, firefoxUserPrefs: { 'media.volume_scale': '0.0', ...(bare ? { 'webgl.disabled': true } : {}) } } : name === 'chromium' ? { channel: 'chromium', args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist'] } : {}) }); } catch (error) { bad++; console.log(`${name} does not start: ${String(error.message).slice(0, 600)}`); continue; }
  console.log(`${name} ${browser.version()}`);
  for (const page of words) if (await (bare ? told : look)(browser, name, page)) bad++;
  await browser.close();
}
process.exitCode = bad ? 1 : 0;
