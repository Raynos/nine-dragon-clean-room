// Stills of a page, taken for everybody by one run: it opens the browser once, and a page once for all who want the same one.
//
//   node tools/stills.mjs page='/one/?at=wreck' go=3 shot=/tmp/a.png go=2 shot=/tmp/b.png
//   L16='L16 M2' node tools/stills.mjs page='/one/?m=2' go=1 shot=/tmp/c.png       for mission 2 (missions 2 to 6 share a run)
//
// The steps are done in their order:
//   page=/one/?at=dark     the page, on the server for everybody (tools/pages.mjs: the working tree as it is); a whole address goes to a server of yours.
//                          The mission page gets new, mute, still and ratio by itself, so it moves only by `go`, however busy the Mac is
//   view=1280x720          the window (1600x900 without it), before the first picture
//   go=2.5                 so many seconds of the game, frame by frame (`window.one.go`; on other pages it waits so long)
//   wait=2                 so many seconds of the clock
//   press=KeyE             a key          js='one.run.beat.id'   something to do there; what it gives back is printed
//   shot=/path/a.png       a picture (.png or .jpg)
//
// A picture is taken only when the page has uncovered itself; if a beat holds it dark on purpose, that is said.
// It ends when your pictures are there, with what the page said and its faults: 0 for well, 1 when something failed. Wishes without
// `press` and `js` for the same page and window share one opening of it. The first to come starts the run; those who come while it
// waits or runs are served by it too. One run and one browser for mission 1, one for missions 2 to 6.
import { execFile, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { shared } from './pages.mjs';

const ROOT = resolve(import.meta.dirname, '..'), PORT = Number(process.env.PAGES_PORT ?? 47353), pause = (s) => new Promise((r) => setTimeout(r, s * 1000));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const read = (path) => { try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return null; } };
const write = (path, what) => { writeFileSync(`${path}.new`, JSON.stringify(what)); renameSync(`${path}.new`, path); };
// (the same folder for everybody on this Mac, whatever their TMPDIR says; elsewhere there is only the plain one)
const temp = process.platform === 'darwin' ? (await promisify(execFile)('getconf', ['DARWIN_USER_TEMP_DIR'])).stdout.trim() : tmpdir();
const mark = markOf(process.env.L16);
const folder = join(process.env.STILLS_DIR ?? join(temp, 'nine-dragon-stills'), mark.replace(/\W+/g, '-')), taker = join(folder, 'taker.json');
const PLAIN = new Set(['go', 'shot']);

/** whose run it is: missions 2 to 6 share one, for they stand in the line together */
export function markOf(said) { return !said ? 'L16 M1' : /^L16 M[2-6]\b/.test(said) ? 'L16 M2 to M6' : said === '1' ? 'L16' : said; }

/** what is asked for, from the words of the command */
export function wishOf(words) {
  const wish = { page: null, view: '1600x900', steps: [] };
  for (const word of words) {
    const at = word.indexOf('='), what = word.slice(0, at), how = word.slice(at + 1);
    if (what === 'page') wish.page = how; else if (what === 'view') wish.view = how;
    else if (what === 'go' || what === 'wait') { if (!(Number(how) >= 0)) throw new Error(`${what} needs seconds: ${word}`); wish.steps.push([what, Number(how)]); }
    else if (what === 'press' || what === 'js') wish.steps.push([what, how]);
    else if (what === 'shot') { if (!/\.(png|jpe?g)$/.test(how)) throw new Error(`a picture ends in .png or .jpg: ${word}`); wish.steps.push([what, resolve(how)]); }
    else throw new Error(`unknown: ${word}`);
  }
  if (!wish.page) throw new Error('page= is missing'); if (!/^\d+x\d+$/.test(wish.view)) throw new Error('view= is like 1280x720');
  if (!wish.steps.some(([what]) => what === 'shot')) throw new Error('no shot= : nothing to take');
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
    const url = addressOf(one.page, port), plain = one.steps.every(([what]) => PLAIN.has(what)), same = plain && out.find((o) => o.plain && o.url === url && o.view === one.view);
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
      if (/not start/.test(await ab('eval', 'document.getElementById("wait")?.textContent||""'))) throw new Error('the page says that it could not start');
      if (is === 'dark' && ++dark > 4) return is; if (is !== 'dark') dark = 0;   // (a beat may be played behind the black on purpose)
      await wait(.5);
    } while (Date.now() < end);
    return is;
  } finally { await ab('eval', 'clearInterval(window.__p);1').catch(() => ''); }
}

const waiting = () => (existsSync(folder) ? readdirSync(folder) : []).filter((n) => /^wish-.*\.json$/.test(n)).map((n) => read(join(folder, n))).filter((w) => w && alive(w.pid)).sort((a, b) => a.at - b.at);

class Late extends Error {}

/** Waits until the server has given the page once: under load that took 97 s, and the page's own 100 s ran meanwhile. */
export async function answered(url, seconds = 180) {
  try { const r = await fetch(url, { signal: AbortSignal.timeout(seconds * 1000) }); await r.text(); return r.ok; } catch { return false; }
}

/** the run that has its place in the line: serves all wishes, also those that come while it is at it */
async function take() {
  const other = read(taker); if (other?.in && other.pid !== process.pid && alive(other.pid)) return;   // (two at once would share one browser)
  write(taker, { pid: process.pid, in: true });
  const session = `nine-dragon-stills-${mark.replace(/\W+/g, '').toLowerCase()}`, ab = async (...a) => (await promisify(execFile)('agent-browser', ['--session', session, ...a], { timeout: 120_000, maxBuffer: 1 << 26 })).stdout.trim();
  const start = Date.now(); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130));
  try {
    for (let idle = 0; idle < 4 && Date.now() - start < 8 * 60_000;) {
      const some = waiting(); if (!some.length) { idle++; await pause(1); continue; } idle = 0;
      if (some.some((w) => !/^https?:/.test(w.page))) await shared(PORT);
      const round = rounds(some)[0], said = Object.fromEntries(round.wishes.map((w) => [w.id, []])), all = (line) => { for (const w of round.wishes) said[w.id].push(line); }; let ok = true;
      try {
        const [w, h] = round.view.split('x'); await ab('set', 'viewport', w, h); await ab('errors', '--clear').catch(() => ''); await answered(round.url); await ab('open', round.url);
        const mission = /\/one\/?\?/.test(round.url), opened = Date.now();
        if (mission) { const is = await uncovered(ab, 100); if (is === 'no game' || is === 'covered') throw new Late(`the page had not uncovered itself after 100 s: ${await ab('eval', 'document.getElementById("wait")?.textContent||""').catch(() => '')}`); }
        all(`open after ${((Date.now() - opened) / 1000).toFixed(0)} s: ${round.url}`);
        for (const s of round.steps) {
          if (s.what === 'go') { if (mission) await ab('eval', `one.go(${s.how}).then(()=>1)`); else await pause(s.how); }
          else if (s.what === 'wait') await pause(s.how); else if (s.what === 'press') await ab('press', s.how);
          else if (s.what === 'js') said[s.for].push(await ab('eval', s.how));
          else {
            mkdirSync(dirname(s.how), { recursive: true });
            if (mission) { const is = await uncovered(ab, 60); if (is !== 'clear') said[s.for].push(is === 'dark' ? 'black here: the beat itself holds the picture dark' : `the page was still ${is} after 60 s`); }
            await ab('screenshot', s.how); said[s.for].push(s.how);
          }
        }
      } catch (e) {
        // (on a full machine a page may need longer than that: such wishes come once more, behind the others)
        if (e instanceof Late && round.wishes.every((w) => !w.again)) { for (const w of round.wishes) write(join(folder, `wish-${w.id}.json`), { ...w, at: Date.now(), again: true }); continue; }
        ok = false; all(`failed: ${String(e.stderr || e.message).trim().slice(0, 800)}`); }
      const faults = await ab('errors').catch(() => ''); if (faults) all(`faults of the page:\n${faults.slice(0, 1500)}`);
      for (const w of round.wishes) { rmSync(join(folder, `wish-${w.id}.json`), { force: true }); write(join(folder, `done-${w.id}.json`), { ok, said: said[w.id], shared: round.wishes.length }); }
    }
  } finally { await ab('close').catch(() => ''); if (read(taker)?.pid === process.pid) rmSync(taker, { force: true }); }
}

/** puts the wish down, sees to it that a run is under way, and waits for the pictures */
async function ask(words) {
  let wish; try { wish = wishOf(words); } catch (e) { console.error(`${e.message}\nusage: node tools/stills.mjs page='/one/?at=wreck' go=3 shot=/path/a.png   (more in the head of the file)`); process.exit(2); }
  mkdirSync(folder, { recursive: true }); const id = `${Date.now()}-${process.pid}`, mine = join(folder, `wish-${id}.json`), done = join(folder, `done-${id}.json`);
  write(mine, { ...wish, id, at: Date.now(), pid: process.pid }); const drop = () => rmSync(mine, { force: true });
  process.on('exit', drop); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130));
  let told = 0, tries = 0;
  for (;;) {
    const is = read(done); if (is) { rmSync(done, { force: true }); console.log(is.said.join('\n') + (is.shared > 1 ? `\n(one opening of the page for ${is.shared} wishes)` : '')); process.exit(is.ok ? 0 : 1); }
    const now = read(taker);
    if (!now || !alive(now.pid)) {
      if (tries >= 3) { console.error('Three runs ended without taking this picture.'); process.exit(1); }
      // (only one starts the run: the file is made whole or not at all)
      rmSync(taker, { force: true });
      try { writeFileSync(taker, JSON.stringify({ pid: process.pid }), { flag: 'wx' }); } catch { await pause(1); continue; }
      tries++; const run = spawn(process.execPath, [join(ROOT, 'tools/timing.mjs'), '--busy', '--label', `${mark}: stills for everybody, 3 min`, '--', process.execPath, import.meta.filename, '--take'], { cwd: ROOT, stdio: 'ignore', detached: true });
      write(taker, { pid: run.pid }); run.unref();
    }
    if (Date.now() - told > 60_000) { told = Date.now(); const now = read(taker); console.log(now?.in ? 'The run is at it.' : `Waiting for its place in the line: ${waiting().length} wishes so far. No need to start anything else.`); }
    await pause(1);
  }
}

if (import.meta.main) await (process.argv[2] === '--take' ? take() : ask(process.argv.slice(2)));
