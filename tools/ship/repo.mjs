// The git half of `ship`: one lock, taking in the server's commits, and building a commit out of
// named files only. It never uses the shared index to build a commit, and never runs stash, reset,
// checkout, restore, clean, pull or a forced push.
//
// `held` files: the server changed a file that somebody here has unfinished work in. Their copy is
// left alone, and we remember which version it was made from. When that file is shipped, the two are
// joined line by line, so the server's change is not undone by accident.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, readlinkSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Worker } from 'node:worker_threads';

/** Something the person running the tool can put right. Shown without a stack trace. */
export class Refused extends Error {}

/** Run a program. Its input goes through a file: through a pipe, git once waited for ever for the end
 *  of a 0.4 MB file, with the lock held. Whatever hangs is ended after two minutes. */
export function runWith(command, args, { input, ...options } = {}) {
  const settings = { encoding: 'utf8', maxBuffer: 1 << 30, timeout: 120_000, killSignal: 'SIGKILL', ...options };
  if (input === undefined) return spawnSync(command, args, settings);
  const file = join(own, `input.${process.pid}`);
  writeFileSync(file, input);
  const from = openSync(file, 'r');
  try { return spawnSync(command, args, { ...settings, stdio: [from, 'pipe', 'pipe'] }); } finally {
    closeSync(from);
    rmSync(file, { force: true });
  }
}
const run = (args, options = {}) =>
  runWith('git', ['-c', 'gc.auto=0', '-c', 'maintenance.auto=false', '-c', 'core.quotePath=false', ...args], { cwd: root, ...options });

export const root = (() => {
  const found = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (found.status !== 0) throw new Refused('Run this inside the repository.');
  return found.stdout.trim();
})();

export function git(args, options = {}) {
  // Another helper's git may hold the shared index for a moment.
  for (let tries = 0; ; tries++) {
    const done = run(args, options);
    if (done.status === 0) return options.encoding === null ? done.stdout : done.stdout.trim();
    if (/index\.lock|cannot lock ref/.test(String(done.stderr)) && tries < 100) { sleep(100); continue; }
    throw new Error(`git ${args.join(' ')}\n${done.error?.code === 'ETIMEDOUT' ? 'It hung, so it was ended. Ship again.' : done.stderr}`);
  }
}
const ok = (args) => run(args).status === 0;
export const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export const own = resolve(root, git(['rev-parse', '--git-common-dir']), 'ship');
mkdirSync(own, { recursive: true });
const HELD = join(own, 'held.json');
const JOURNAL = join(own, 'journal.json');
/** What was refused, so that --joined-by-hand is not said of a file nobody has touched since. */
const TURNED = join(own, 'turned.json');
const readJson = (file, otherwise) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : otherwise);
const writeJson = (file, value) => {
  writeFileSync(`${file}.${process.pid}`, JSON.stringify(value, null, 1));
  renameSync(`${file}.${process.pid}`, file);
};

/** Ends this process after so many seconds, from a thread of its own, so it works whatever hangs. */
function endAfter(seconds, text) {
  return new Worker(`const { workerData: w } = require('node:worker_threads');
    setTimeout(() => { require('node:fs').writeSync(2, w.text); process.kill(process.pid, 'SIGKILL'); }, w.seconds * 1000);`,
  { eval: true, workerData: { seconds, text } });
}

/** Who holds a lock now. Each holder has a note of its own, since several may share one. A note whose
 *  process is gone says nothing. */
function holders(name) {
  const living = readdirSync(own).filter((file) => file.startsWith(`${name}.holder.`)).filter((file) => {
    try { process.kill(Number(file.split('.').pop()), 0); return true; } catch (error) {
      if (error.code === 'EPERM') return true;
      rmSync(join(own, file), { force: true });
      return false;
    }
  });
  return living.map((file) => { try { return readFileSync(join(own, file), 'utf8'); } catch { return ''; } }).filter(Boolean).join('; ') || 'another helper';
}

/** The place of whoever asks first is before all who ask later. Its name sorts by itself: the time it began, then the process. SHIP_FIRST=1 stands before all others: for a fault in the
 *  public game, on the lead's word only. */
export const myTurn = (at = Date.now()) => `${process.env.SHIP_FIRST === '1' ? 0 : 1}-${at}-${process.pid}`;
/** Who stands before me in that line. A place whose process is gone is thrown away. Whoever waits writes his place anew each time he asks: one that is 30 seconds old belongs to nobody, also
 *  when another program has got its process number since. */
function before(name, turn) {
  const all = readdirSync(own).filter((file) => file.startsWith(`${name}.turn.`)).filter((file) => {
    try { process.kill(Number(file.split('-').pop()), 0); return true; } catch (error) { if (error.code === 'EPERM') return true; rmSync(join(own, file), { force: true }); return false; }
  });
  const fresh = (file) => { try { return Date.now() - statSync(join(own, file)).mtimeMs < 30_000; } catch { return false; } };
  return all.filter((file) => file.slice(name.length + 6) < turn && fresh(file)).length;
}

/** Waited as long as `patience` allows. */
export class Busy extends Error {}

/** One at a time. The system drops the lock when its holder dies, so it can never go stale. `what` is
 *  shown to those who wait. After `limit` seconds the holder is ended, and the next ship puts right
 *  whatever it had begun. With `patience`, in seconds, it stops waiting and throws Busy.
 *  `turn` (myTurn): in the order of asking. Without it everybody asks again ten times a second and luck decides: with twenty waiting, some stood there for twenty minutes (23 December 2026). */
export async function withLock(name, work, log = console.error, { shared = false, what = '', limit = 0, patience = 0, turn = '' } = {}) {
  const lock = new DatabaseSync(join(own, `${name}.lock`), { timeout: 0 });
  const who = join(own, `${name}.holder.${process.pid}`);
  const started = Date.now();
  const place = turn && join(own, `${name}.turn.${turn}`);
  let said = 0;
  try { for (;;) {
    if (place) writeFileSync(place, '');
    const ahead = place ? before(name, turn) : 0;
    try { if (ahead) throw new Error('busy: not my turn'); lock.exec(shared ? 'BEGIN; SELECT * FROM sqlite_schema' : 'BEGIN EXCLUSIVE'); break; } catch (error) {
      if (lock.isTransaction) lock.exec('ROLLBACK');
      if (!/locked|busy/i.test(error.message)) throw error;
      if (patience && Date.now() - started > patience * 1000) { lock.close(); throw new Busy(); }
      if (Date.now() - started > 30 * 60_000) throw new Refused(`Waited 30 minutes for the ${name} lock. Tell the lead.`);
      if (Date.now() - said > 15_000) {
        said = Date.now();
        log(`Waiting for the ${name} lock${place ? `, ${ahead ? `${ahead} before you` : 'you are next'}` : ''}. Now: ${holders(name)}`);
      }
      sleep(ahead > 1 ? 300 : 100 + Math.random() * 100);
    }
  } } finally { if (place) rmSync(place, { force: true }); }
  const watch = limit && endAfter(limit, `Held the ${name} lock for ${limit} seconds, so this was ended for the others. Your files are as they were.\n`
    + 'If it said "Pushed as" above, the commit is on the server. If not, ship again.\n');
  try {
    writeFileSync(who, `process ${process.pid}, since ${new Date().toTimeString().slice(0, 8)}${what && `, ${what}`}`);
    return await work();
  } finally {
    if (watch) await watch.terminate();
    rmSync(who, { force: true });
    lock.exec('ROLLBACK');
    lock.close();
  }
}

// Files, as git sees them: { mode, sha }, or null when there is none.

const blobSha = (bytes) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');

function onDisk(path, file = join(root, path)) {
  let stat;
  try { stat = lstatSync(file); } catch { return null; }
  if (stat.isDirectory()) return { mode: '040000', sha: 'folder' };
  if (stat.isSymbolicLink()) return { mode: '120000', sha: blobSha(Buffer.from(readlinkSync(file))) };
  return { mode: stat.mode & 0o111 ? '100755' : '100644', sha: blobSha(readFileSync(file)) };
}

const same = (a, b) => a?.sha === b?.sha && a?.mode === b?.mode;

function inIndex(paths) {
  const found = new Map();
  for (let i = 0; i < paths.length; i += 500) {
    const text = git(['--literal-pathspecs', 'ls-files', '-z', '--stage', '--', ...paths.slice(i, i + 500)]);
    for (const line of text.split('\0')) {
      const match = line.match(/^(\d{6}) ([0-9a-f]{40}) \d\t([^]*)$/);
      if (match) found.set(match[3], { mode: match[1], sha: match[2] });
    }
  }
  return found;
}
/** ls-tree reads plain paths, not patterns. */
function inTree(tree, paths) {
  const found = new Map();
  for (let i = 0; i < paths.length; i += 500) {
    for (const line of git(['ls-tree', '-z', tree, '--', ...paths.slice(i, i + 500)]).split('\0')) {
      const match = line.match(/^(\d{6}) \w+ ([0-9a-f]{40})\t([^]*)$/);
      if (match) found.set(match[3], { mode: match[1], sha: match[2] });
    }
  }
  return found;
}

/** What changed between two commits or trees: [{ path, from, to }]. */
export function changes(from, to) {
  if (from === to) return [];
  const parts = git(['diff-tree', '-r', '-z', '--no-renames', from, to]).split('\0');
  const found = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const [oldMode, newMode, oldSha, newSha] = parts[i].slice(1).split(' ');
    const side = (mode, sha) => (mode === '000000' ? null : { mode, sha });
    found.push({ path: parts[i + 1], from: side(oldMode, oldSha), to: side(newMode, newSha) });
  }
  return found;
}

// Starting git takes a tenth of a second or more on a busy machine, and every index edit writes the
// whole index again. So anything done to each file of a commit goes to git in one call for them all.

/** The size of every blob, by its hash. */
export function blobSizes(shas) {
  if (!shas.length) return new Map();
  return new Map(git(['cat-file', '--batch-check=%(objectname) %(objectsize)'], { input: shas.join('\n') + '\n' })
    .split('\n').map((line) => line.split(' ')).map(([sha, size]) => [sha, Number(size)]));
}

/** The bytes of every blob, by its hash. */
export function readBlobs(shas) {
  const found = new Map(), all = [...new Set(shas)];
  if (!all.length) return found;
  const out = git(['cat-file', '--batch'], { input: all.join('\n') + '\n', encoding: null });
  for (let at = 0; at < out.length;) {
    const end = out.indexOf(10, at), [sha, type, size] = out.toString('latin1', at, end).split(' ');
    if (type !== 'blob') throw new Error(`git has no file ${sha}`);
    found.set(sha, out.subarray(end + 1, end + 1 + Number(size)));
    at = end + 2 + Number(size);
  }
  return found;
}

/** Store files as they are on disk, and give back their hashes in the same order. */
function store(files) {
  // Git reads one path a line, so a name with a line break or a leading quote goes by itself.
  const plain = files.filter((file) => !/[\n\r"]/.test(file)), found = new Map();
  if (plain.length) {
    const shas = git(['hash-object', '-w', '--no-filters', '--stdin-paths'], { input: plain.join('\n') + '\n' }).split('\n');
    plain.forEach((file, i) => found.set(file, shas[i]));
  }
  return files.map((file) => found.get(file) ?? git(['hash-object', '-w', '--stdin'], { input: readFileSync(file) }));
}

/** Put many entries in an index at once. An entry of null takes the path out. */
function setAll(edits, options = {}) {
  if (!edits.length) return;
  git(['update-index', '-z', '--index-info'], { ...options, input: edits.map(([path, entry]) =>
    `${entry ? `${entry.mode} ${entry.sha}` : `0 ${'0'.repeat(40)}`}\t${path}\0`).join('') });
}

/** Put the committed version on disk, but only over the exact version we expect to find there. */
function replaceOnDisk(path, expected, wanted) {
  const file = join(root, path), aside = join(own, `aside.${process.pid}`);
  if (expected) {
    try { renameSync(file, aside); } catch { return false; }
    if (!same(onDisk(path, aside), expected)) { renameSync(aside, file); return false; }
  } else {
    // Nothing of that name, and no file or link standing where one of its folders must go.
    if (onDisk(path)) return false;
    for (let up = dirname(path); up !== '.'; up = dirname(up)) {
      const above = onDisk(up);
      if (above && above.sha !== 'folder') return false;
    }
  }
  if (wanted) {
    try { git(['checkout-index', '--force', '--', path]); } catch (error) {
      if (expected && !existsSync(file)) renameSync(aside, file);
      throw error;
    }
  }
  rmSync(aside, { force: true });
  return true;
}

/** After `main` moved from one commit to another: bring the index and the untouched files along. */
function settle(from, to, snaps) {
  const held = readJson(HELD, {});
  const moved = new Map(changes(from, to).map((change) => [change.path, change]));
  const paths = [...new Set([...moved.keys(), ...Object.keys(held), ...Object.keys(snaps)])];
  const wanted = inTree(to, paths), staged = inIndex(paths);
  const beforeOf = (path) => (moved.has(path) ? moved.get(path).from : wanted.get(path) ?? null);
  // Something staged by hand is somebody's work too.
  setAll(paths.filter((path) => path in snaps || same(staged.get(path) ?? null, beforeOf(path)))
    .filter((path) => !same(staged.get(path) ?? null, wanted.get(path) ?? null)).map((path) => [path, wanted.get(path) ?? null]));
  for (const path of paths) {
    const target = wanted.get(path) ?? null;
    const base = path in snaps ? snaps[path] : path in held ? held[path] : beforeOf(path);
    const now = onDisk(path);
    if (same(now, target) || same(base, target)) delete held[path];
    else if (same(now, base) && replaceOnDisk(path, base, target)) delete held[path];
    else held[path] = base;
  }
  writeJson(HELD, held);
}

const MAIN = 'refs/heads/main';
export const tip = () => git(['rev-parse', MAIN]);

/** Move local `main` forward. False when somebody else moved it first. */
function advance(from, to, snaps = {}) {
  if (from === to) return true;
  writeJson(JOURNAL, { from, to, snaps });
  if (!ok(['update-ref', '-m', 'ship', MAIN, to, from])) { rmSync(JOURNAL); return false; }
  settle(from, to, snaps);
  rmSync(JOURNAL);
  return true;
}

/** A ship that was cut off half way is finished by the next one. */
function recover() {
  const journal = readJson(JOURNAL, null);
  if (!journal) return;
  if (ok(['merge-base', '--is-ancestor', journal.to, MAIN])) settle(journal.from, tip(), journal.snaps);
  rmSync(JOURNAL);
}

export function fetch() {
  let done;
  // (somebody who fetches at the same moment has the name in his hand: that is no reason to lose one's place in the line)
  for (let tries = 0; tries < 20; tries++) {
    done = run(['fetch', '--quiet', '--no-tags', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
    if (done.status === 0 || !/cannot lock ref|\.lock/.test(done.stderr)) break;
    sleep(100 + Math.random() * 200);
  }
  if (done.status !== 0) throw new Refused(`Could not reach the server. Nothing was committed and your files are as they were.\n${done.stderr}`);
  return git(['rev-parse', 'refs/remotes/origin/main']);
}

/** Bring the server's commits in. Returns the new tip. Call it under the lock. `fetched`: somebody asked the server a moment ago, and if it has moved since, it refuses the push. */
export function takeIn(say = () => {}, { fetched = false } = {}) {
  if (git(['symbolic-ref', '-q', 'HEAD']) !== MAIN) throw new Refused('This folder is not on main. Tell the lead.');
  recover();
  for (;; fetched = false) {
    const server = fetched ? git(['rev-parse', 'refs/remotes/origin/main']) : fetch(), here = tip();
    let next = here;
    if (ok(['merge-base', '--is-ancestor', here, server])) next = server;
    else if (!ok(['merge-base', '--is-ancestor', server, here])) {
      const merged = run(['merge-tree', '--write-tree', '--name-only', here, server]);
      if (merged.status !== 0) {
        throw new Refused(`A commit made here and one on the server change the same lines. Tell the lead.\n${merged.stdout}`);
      }
      next = git(['commit-tree', merged.stdout.split('\n')[0], '-p', here, '-p', server, '-m', 'Join the commits made here and on the server']);
    }
    // (a commit past this tool of a file that was held back: what it undid is put back, in a commit of its own)
    const lost = undone(next), back = lost.filter(({ again }) => again), snaps = {};
    if (back.length) {
      const index = join(own, `back.${process.pid}`), env = { ...process.env, GIT_INDEX_FILE: index };
      try {
        git(['read-tree', next], { env }); setAll(back.map(({ path, again }) => [path, again]), { env });
        next = git(['commit-tree', git(['write-tree'], { env }), '-p', next, '-m', `Put back what a commit made by hand had undone in ${back.map(({ path }) => path.split('/').pop()).join(', ')}`.slice(0, 160)]);
      } finally { rmSync(index, { force: true }); }
      for (const { path, mine } of back) snaps[path] = mine;
    }
    if (advance(here, next, snaps)) {
      for (const { path, commit, before, again } of lost) say(`${path}: commit ${commit} undid what the server had changed in it. ${again ? 'Both sides are joined again. Read the file.' : `It could not be joined by itself. What it had before: git show ${before}`}`);
      if (here === next) settle(next, next, {});
      return next;
    }
  }
}

export const heldFiles = () => Object.keys(readJson(HELD, {}));

/** Both sides joined, as a blob; null when they change the same lines. */
function join3(mine, old, theirs) {
  const done = run(['merge-file', '--object-id', '-p', mine, old, theirs], { encoding: null });
  return done.status === 0 ? git(['hash-object', '-w', '--stdin'], { input: done.stdout }) : null;
}

/** Files that were held back here and then committed past this tool, as they were: that undid what the server had. `again`: both sides joined; null when only a person can. */
function undone(at) {
  const held = readJson(HELD, {}), all = Object.keys(held), now = inTree(at, all), out = [];
  for (const path of all) {
    const old = held[path], mine = now.get(path) ?? null;
    if (!old || !mine || same(mine, old) || !same(onDisk(path), mine)) continue;
    const commit = git(['log', '-1', '--format=%H', at, '--', path]), before = commit && ok(['rev-parse', '-q', '--verify', `${commit}^`]) ? inTree(`${commit}^`, [path]).get(path) ?? null : null;
    if (!before || same(before, old)) continue;
    const both = join3(mine.sha, old.sha, before.sha);
    if (both !== mine.sha) out.push({ path, mine, commit: commit.slice(0, 8), before: before.sha.slice(0, 12), again: both && { mode: mine.mode, sha: both } });
  }
  return out;
}

/** What the server changed in a held file, and what was changed here, both since the version the work began with. */
export function sides(path) {
  const old = readJson(HELD, {})[path], theirs = inTree(tip(), [path]).get(path), now = onDisk(path);
  if (!old || !theirs || !now) return `${path}: not changed on both sides.`;
  const mine = git(['hash-object', '-w', '--', join(root, path)]);
  return `=== ${path}: what the server changed\n${git(['diff', old.sha, theirs.sha])}\n\n=== ${path}: what you changed\n${git(['diff', old.sha, mine])}`;
}

/** Paths as given on the command line, checked and made relative to the repository. */
export function named(paths, at = tip()) {
  if (!paths.length) throw new Refused('Name the files to commit, after --.');
  const clean = paths.map((path) => {
    const inside = relative(root, isAbsolute(path) ? path : resolve(process.cwd(), path)).replaceAll('\\', '/');
    if (!inside || inside.startsWith('..')) throw new Refused(`${path}: outside the repository.`);
    return inside;
  });
  const known = inTree(at, clean), added = clean.filter((path) => !known.has(path));
  const ignored = new Set(added.length ? run(['check-ignore', '--no-index', '-z', '--stdin'], { input: added.join('\0') }).stdout.split('\0') : []);
  for (const path of clean) {
    const now = onDisk(path);
    if (now?.sha === 'folder') throw new Refused(`${path} is a folder. Name each file, so that nobody else's work comes along.`);
    if (!now && !known.has(path) && !inIndex([path]).has(path)) throw new Refused(`${path}: no such file.`);
    if (now && ignored.has(path)) throw new Refused(`${path} is on the ignore list.`);
  }
  return [...new Set(clean)];
}

/** A tree made of `base` and the named files as they are on disk now. Touches nothing shared. */
export function buildTree(base, paths, { byHand = false } = {}) {
  const held = readJson(HELD, {}), known = inTree(base, paths);
  const index = join(own, `index.${process.pid}`), env = { ...process.env, GIT_INDEX_FILE: index };
  const snaps = {}, joined = [], edits = [];
  try {
    git(['read-tree', base], { env });
    const disk = new Map(paths.map((path) => [path, onDisk(path)]));
    const plain = paths.filter((path) => disk.get(path) && disk.get(path).mode !== '120000');
    const stored = new Map(store(plain.map((path) => join(root, path))).map((sha, i) => [plain[i], sha]));
    for (const path of paths) {
      const now = disk.get(path);
      const sha = now && (stored.get(path) ?? git(['hash-object', '-w', '--stdin'], { input: readlinkSync(join(root, path)) }));
      let entry = now && { mode: now.mode, sha };
      snaps[path] = entry;
      const theirs = known.get(path) ?? null;
      if (path in held && !same(entry, theirs)) {
        const old = held[path], both = entry && theirs && old ? join3(entry.sha, old.sha, theirs.sha) : null, turned = readJson(TURNED, {});
        if (both) {
          // (also with --joined-by-hand: whoever did join them gets his own file back out of this, and whoever only said so loses nobody's work)
          if (both !== entry.sha) joined.push(path);
          entry = { mode: entry.mode, sha: both };
        } else if (!byHand || (entry && untouched(path, turned[path], `${entry.sha} ${theirs?.sha}`))) {
          writeJson(TURNED, { ...turned, [path]: { pair: `${entry?.sha} ${theirs?.sha}`, at: Date.now() } });
          throw new Refused(`${path}: the server changed the same lines while you were working${byHand ? ', and your file is still as it was when it was refused' : ''}.\n`
            + `  See both sides: node tools/ship.mjs --sides ${path}\n`
            + '  Bring the server\'s changes into your file' + (BAKED.test(path) ? ' (it is baked: take in main, then bake it again)' : '') + ', then ship again with --joined-by-hand.');
        }
      }
      if (entry || theirs) edits.push([path, entry]);
    }
    setAll(edits, { env });
    return { tree: git(['write-tree'], { env }), snaps, joined };
  } finally {
    rmSync(index, { force: true });
  }
}

/** Files a tool bakes from the whole city: nobody joins those by hand, one bakes them again, and the same bytes can come out. */
const BAKED = /^src\/zone\/city\/(ways|land|edges)\//;
/** Is a refused file still the one that was refused? A baked one counts as new once it has been written again since. (Older notes are a bare text, with no time.) */
function untouched(path, note, pair) {
  if ((note?.pair ?? note) !== pair) return false;
  return !(BAKED.test(path) && statSync(join(root, path)).mtimeMs > (note.at ?? 0));
}

/** Write a tree out into a folder of its own. The index remembers what is there, so the next time is quick. */
export function writeOut(tree, folder, without = []) {
  mkdirSync(folder, { recursive: true });
  if (without.length) {
    const slim = join(own, `slim.${process.pid}`), env = { ...process.env, GIT_INDEX_FILE: slim };
    git(['read-tree', tree], { env });
    git(['rm', '-r', '-f', '-q', '--cached', '--ignore-unmatch', '--', ...without], { env });
    tree = git(['write-tree'], { env });
    rmSync(slim, { force: true });
  }
  const index = `${folder}.index`;
  git(['--work-tree', folder, 'read-tree', '--reset', '-u', tree], { cwd: folder, env: { ...process.env, GIT_INDEX_FILE: index, GIT_DIR: dirname(own) } });
  return folder;
}

/** The server's newest commit that `base` holds. Another helper's fetch may have moved origin/main past it. */
export const serverIn = (base) => git(['merge-base', base, 'refs/remotes/origin/main']);

/** Commit the tree and publish it. Gives { commit }, or { why, moved } when it has to be done again on a newer base. */
export function publish(base, tree, message, snaps, pushed = () => {}) {
  const commit = git(['commit-tree', tree, '-p', base, '-F', '-'], { input: message });
  const push = run(['push', '--quiet', 'origin', `${commit}:${MAIN}`]);
  if (push.status !== 0) {
    const now = fetch();
    // The answer can get lost after the push has worked.
    if (!ok(['merge-base', '--is-ancestor', commit, now])) return { why: push.stderr, moved: !ok(['merge-base', '--is-ancestor', now, base]) };
  }
  // From here on it is on the server, whatever else goes wrong.
  pushed(commit);
  if (!advance(base, commit, snaps)) {
    // Somebody committed by hand in between. The commit is on the server; join the two.
    takeIn();
    settle(tip(), tip(), snaps);
  }
  return { commit };
}

export const fileAt = (commit, path) => (inTree(commit, [path]).has(path) ? git(['show', `${commit}:${path}`]) : null);
