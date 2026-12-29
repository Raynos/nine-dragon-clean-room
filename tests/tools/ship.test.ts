import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error a plain script without types
import { PLAN } from '../../tools/ship/plan.mjs';

// `ship` in a repository of its own: a server, the shared folder, and the owner's browser.
const TOOLS = resolve(import.meta.dirname, '../../tools');
let home: string, here: string, browser: string;

const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
const put = (path: string, text: string, at = here) => { mkdirSync(dirname(join(at, path)), { recursive: true }); writeFileSync(join(at, path), text); };
const read = (path: string, at = here) => readFileSync(join(at, path), 'utf8');
const online = (path: string) => git(join(home, 'server.git'), 'show', `main:${path}`);
const ship = (subject: string, ...files: string[]) => {
  const done = spawnSync(process.execPath, [join(TOOLS, 'ship.mjs'), '-m', subject, '--', ...files], { cwd: here, encoding: 'utf8' });
  return { ok: done.status === 0, said: done.stdout + done.stderr };
};
const tool = (...args: string[]) => { const done = spawnSync(process.execPath, [join(TOOLS, 'ship.mjs'), ...args], { cwd: here, encoding: 'utf8' }); return { ok: done.status === 0, said: done.stdout + done.stderr }; };
const fromBrowser = (path: string, text: string) => {
  git(browser, 'pull', '-q');
  put(path, text, browser);
  git(browser, 'add', path);
  git(browser, 'commit', '-qm', 'Edit from a browser');
  git(browser, 'push', '-q');
};
const LINES = Array.from({ length: 20 }, (_, i) => `line ${i}`);
const lines = (changes: Record<number, string>) => LINES.map((line, i) => changes[i] ?? line).join('\n') + '\n';

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'ship-'));
  here = join(home, 'here'); browser = join(home, 'browser');
  git(home, 'init', '-q', '--bare', '-b', 'main', 'server.git');
  for (const folder of [here, browser]) {
    git(home, 'clone', '-q', 'server.git', folder);
    git(folder, 'config', 'user.name', 'Pat Quillfeather');
    git(folder, 'config', 'user.email', 'pat@example.com');
    git(folder, 'checkout', '-q', '-B', 'main');
  }
  symlinkSync(resolve(TOOLS, '../node_modules'), join(here, 'node_modules'));
  put('.gitignore', 'node_modules\n.vite\n');
  put('project/OWNER.md', 'go\n\n# Owner\n');
  put('shared.txt', lines({}));
  put('other.txt', 'other\n');
  put('tsconfig.json', JSON.stringify({ compilerOptions: { strict: true, noEmit: true, types: [] }, include: ['src'] }));
  put('src/a.ts', 'export const a: number = 1;\n');
  git(here, 'add', '.');
  git(here, 'commit', '-qm', 'Start');
  git(here, 'push', '-q', '-u', 'origin', 'main');
  git(browser, 'fetch', '-q');
  git(browser, 'reset', '-q', '--hard', 'origin/main');
  git(browser, 'branch', '-q', '--set-upstream-to=origin/main');
});
afterEach(() => rmSync(home, { recursive: true, force: true }));

describe('ship', () => {
  it('identifies Codex and keeps session ids out of the public message', () => {
    put('mine.txt', 'from Codex');
    const done = spawnSync(process.execPath, [join(TOOLS, 'ship.mjs'), '-m', 'Save the opening (V01)', '--', 'mine.txt'],
      { cwd: here, env: { ...process.env, CODEX_THREAD_ID: 'sensitive-value' } });
    expect(done.status).toBe(0);
    expect(git(here, 'log', '-1', '--format=%b')).toBe('Assisted-by: OpenAI Codex');
  });

  it('checks the V3 plan against its own history and respects the owner', () => {
    const book = '| Row | Work | Needs | State |\n|---|---|---|---|\n| V01 | Saves | — | Open |\n| V06 | Visit | V01 | Open |';
    fromBrowser('docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3-remake-PLAN.md', book);
    const check = (row: string) => spawnSync(process.execPath, [join(TOOLS, 'may-start.mjs'), row], { cwd: here, encoding: 'utf8' });
    expect(check('V01').status).toBe(0);
    expect(check('V06')).toMatchObject({status:1,stdout:expect.stringContaining('V01: marked Open')});
    fromBrowser('project/OWNER.md','pause');
    expect(check('V01')).toMatchObject({status:1,stdout:expect.stringContaining('PAUSE')});
  });

  it('commits the named file only, and leaves every other change as it was', () => {
    put('other.txt', 'half done\n');
    put('staged.txt', 'staged by somebody\n');
    git(here, 'add', 'staged.txt');
    put('loose.txt', 'never added\n');
    put('mine.txt', 'mine\n');
    expect(ship('Add mine (B2)', 'mine.txt')).toMatchObject({ ok: true });
    expect(git(here, 'show', '--name-only', '--format=%s', 'origin/main')).toBe('Add mine (B2)\n\nmine.txt');
    expect(git(here, 'log', '-1', '--format=%b')).toContain(process.env.CODEX_THREAD_ID ? 'Assisted-by: OpenAI Codex' : 'Assisted-by: Claude:claude-opus-5-6');
    expect(git(here, 'status', '--short').split('\n')).toEqual(['M other.txt', 'A  staged.txt', '?? loose.txt']);
  });

  it('lands every commit when four helpers ship again and again at once, with a browser editing too', async () => {
    put('other.txt', 'half done\n');
    const helper = async (n: number) => {
      for (let turn = 0; turn < 4; turn++) {
        put(`helper-${n}.txt`, `turn ${turn}\n`);
        const args = [join(TOOLS, 'ship.mjs'), '-m', `Take turn ${turn} as helper ${n} (B${n})`, '--', `helper-${n}.txt`];
        const status = await new Promise((done) => spawn(process.execPath, args, { cwd: here }).on('close', done));
        expect(status).toBe(0);
      }
    };
    const all = Promise.all([1, 2, 3, 4].map(helper));
    for (let i = 0; i < 3; i++) {
      // The browser may lose a race, as a person's would, and then tries again.
      for (let landed = false; !landed;) {
        await new Promise((done) => setTimeout(done, 100));
        try { fromBrowser('notes.md', `note ${i}\n`); landed = true; } catch { git(browser, 'reset', '-q', '--hard', 'origin/main'); }
      }
    }
    await all;
    expect(ship('Bring in the last note (B2)', 'other.txt').ok).toBe(true);
    expect(read('notes.md')).toBe('note 2\n');
    const subjects = git(here, 'log', 'origin/main', '--format=%s').split('\n').filter((line) => line.startsWith('Take turn'));
    expect(new Set(subjects).size).toBe(16);
    expect(subjects.length).toBe(16);
    for (const n of [1, 2, 3, 4]) expect(online(`helper-${n}.txt`)).toBe('turn 3');
    expect(git(here, 'status', '--short')).toBe('');
  }, 300_000);

  it('takes in the server without touching an unfinished file, and joins the two when it is shipped', () => {
    put('shared.txt', lines({ 2: 'mine' }));
    fromBrowser('shared.txt', lines({ 15: 'theirs' }));
    put('mine.txt', 'mine\n');
    const first = ship('Add mine (B2)', 'mine.txt');
    expect(first.said).toContain('left alone until their owner ships them: shared.txt');
    expect(read('shared.txt')).toBe(lines({ 2: 'mine' }));
    expect(online('shared.txt') + '\n').toBe(lines({ 15: 'theirs' }));
    expect(ship('Change line two (B2)', 'shared.txt')).toMatchObject({ ok: true });
    expect(read('shared.txt')).toBe(lines({ 2: 'mine', 15: 'theirs' }));
    expect(online('shared.txt') + '\n').toBe(lines({ 2: 'mine', 15: 'theirs' }));
    expect(git(here, 'status', '--short')).toBe('');
  });

  it('refuses when both changed the same line, and says how to go on', () => {
    put('shared.txt', lines({ 2: 'mine' }));
    fromBrowser('shared.txt', lines({ 2: 'theirs' }));
    const done = ship('Change line two (B2)', 'shared.txt');
    expect(done.ok).toBe(false);
    expect(done.said).toContain('--joined-by-hand');
    expect(read('shared.txt')).toBe(lines({ 2: 'mine' }));
    expect(online('shared.txt') + '\n').toBe(lines({ 2: 'theirs' }));
  });

  it('does not take "joined by hand" for a file nobody has touched since it was refused, and shows both sides', () => {
    put('shared.txt', lines({ 2: 'mine' }));
    fromBrowser('shared.txt', lines({ 2: 'theirs' }));
    expect(ship('Change line two (B2)', 'shared.txt').said).toContain('--sides shared.txt');
    const again = tool('-m', 'Change line two (B2)', '--joined-by-hand', '--', 'shared.txt');
    expect(again.ok).toBe(false);
    expect(again.said).toContain('still as it was');
    expect(online('shared.txt') + '\n').toBe(lines({ 2: 'theirs' }));
    const both = tool('--sides', 'shared.txt').said;
    expect(both).toContain('+theirs'); expect(both).toContain('+mine');
    put('shared.txt', lines({ 2: 'theirs and mine' }));
    expect(tool('-m', 'Change line two (B2)', '--joined-by-hand', '--', 'shared.txt')).toMatchObject({ ok: true });
    expect(online('shared.txt') + '\n').toBe(lines({ 2: 'theirs and mine' }));
  });

  it('takes a baked file that came out the same when it was baked again since it was refused, and not before', () => {
    const baked = 'src/zone/city/ways/a.ways', by = () => tool('-m', 'Bake the ways (B2)', '--joined-by-hand', '--', baked);
    mkdirSync(join(here, 'src/zone/city/ways'), { recursive: true });
    put(baked, 'first'); git(here, 'add', baked); expect(ship('Bake the ways (B2)', baked)).toMatchObject({ ok: true });
    put(baked, 'mine'); fromBrowser(baked, 'theirs');
    expect(ship('Bake the ways (B2)', baked).ok).toBe(false);
    expect(by().said).toContain('still as it was');
    const later = new Date(Date.now() + 5000); put(baked, 'mine'); utimesSync(join(here, baked), later, later);
    expect(by()).toMatchObject({ ok: true });
    expect(online(baked)).toBe('mine');
  });

  it('loses nobody\'s work when "joined by hand" is said of a file that was not joined', () => {
    put('shared.txt', lines({ 2: 'mine' }));
    fromBrowser('shared.txt', lines({ 15: 'theirs' }));
    expect(tool('-m', 'Change line two (B2)', '--joined-by-hand', '--', 'shared.txt')).toMatchObject({ ok: true });
    expect(online('shared.txt') + '\n').toBe(lines({ 2: 'mine', 15: 'theirs' }));
  });

  it('puts back what a commit past this tool undid in a file that was held back', () => {
    put('shared.txt', lines({ 2: 'mine' }));
    fromBrowser('shared.txt', lines({ 15: 'theirs' }));
    expect(tool('--take-in').said).toContain('never with git commit');
    git(here, 'commit', '-qm', 'By hand', '--', 'shared.txt'); git(here, 'push', '-q', 'origin', 'main');
    expect(online('shared.txt') + '\n').toBe(lines({ 2: 'mine' }));
    put('mine.txt', 'mine\n');
    const next = ship('Add mine (B2)', 'mine.txt');
    expect(next.said).toContain('undid what the server had changed');
    expect(read('shared.txt')).toBe(lines({ 2: 'mine', 15: 'theirs' }));
    expect(online('shared.txt') + '\n').toBe(lines({ 2: 'mine', 15: 'theirs' }));
    expect(ship('Change mine (B2)', 'mine.txt').said).not.toContain('undid');
  });

  it('keeps a file nobody added when the server brings one of the same name', () => {
    put('new.txt', 'mine, never added\n');
    fromBrowser('new.txt', 'theirs\n');
    put('mine.txt', 'mine\n');
    expect(ship('Add mine (B2)', 'mine.txt')).toMatchObject({ ok: true });
    expect(read('new.txt')).toBe('mine, never added\n');
  });

  /** Runs after ship has made up its mind and just before its push leaves. */
  const beforePush = (script: string) => {
    put('.git/hooks/pre-push', `#!/bin/sh\nunset GIT_DIR GIT_INDEX_FILE GIT_WORK_TREE\n${script}\n`);
    chmodSync(join(here, '.git/hooks/pre-push'), 0o755);
  };

  it('goes again by itself after losing the race to push, also when another helper has already fetched the winner', () => {
    beforePush(`[ -e "${home}/lost" ] && exit 0; touch "${home}/lost"
      cd "${browser}" && git fetch -q && git merge -q --ff-only origin/main && echo quick > quick.txt && git add quick.txt && git commit -qm Quick && git push -q
      cd "${here}" && git fetch -q`);
    put('mine.txt', 'mine\n');
    expect(ship('Add mine (B2)', 'mine.txt')).toMatchObject({ ok: true });
    expect(existsSync(join(home, 'lost'))).toBe(true);
    expect([online('mine.txt'), online('quick.txt'), read('quick.txt')]).toEqual(['mine', 'quick', 'quick\n']);
    expect(git(here, 'status', '--short')).toBe('');
  });

  it('says that the commit landed when only the tidying up after it fails', () => {
    // Nothing can be written over the note that says which files are held.
    beforePush('rm -f .git/ship/held.json; mkdir .git/ship/held.json');
    put('mine.txt', 'mine\n');
    const first = ship('Add mine (B2)', 'mine.txt');
    expect(first).toMatchObject({ ok: true, said: expect.stringMatching(/Pushed as \w{8}: mine\.txt[^]*do not ship it again/) });
    expect(online('mine.txt')).toBe('mine');
    rmSync(join(here, '.git/ship/held.json'), { recursive: true });
    rmSync(join(here, '.git/hooks/pre-push'));
    expect(ship('Add mine (B2)', 'mine.txt')).toMatchObject({ ok: true, said: expect.stringContaining('Nothing to commit') });
    expect(git(here, 'status', '--short')).toBe('');
  });

  it('does not wait for a timing that is running', async () => {
    const timing = spawn(process.execPath, [join(TOOLS, 'timing.mjs'), '--', process.execPath, '-e', 'console.log("on"); setTimeout(() => {}, 600000)'], { cwd: here, detached: true });
    await new Promise((done) => timing.stdout.once('data', done));
    put('src/mine.ts', 'export const mine = 1;\n');
    const args = [join(TOOLS, 'ship.mjs'), '-m', 'Add mine (B2)', '--', 'src/mine.ts'];
    const done = spawnSync(process.execPath, args, { cwd: here, encoding: 'utf8', timeout: 90_000 });
    process.kill(-timing.pid!);
    expect(done).toMatchObject({ status: 0, stdout: expect.stringContaining('Pushed as') });
  });

  it('gives up when the server keeps saying no, and leaves everything as it was', () => {
    beforePush(`echo try >> "${home}/tries"; exit 1`);
    put('mine.txt', 'mine\n');
    const before = git(here, 'rev-parse', 'main');
    expect(ship('Add mine (B2)', 'mine.txt')).toMatchObject({ ok: false, said: expect.stringContaining('would not take it') });
    expect(readFileSync(join(home, 'tries'), 'utf8')).toBe('try\ntry\ntry\n');
    expect(git(here, 'rev-parse', 'main')).toBe(before);
    expect(git(here, 'status', '--short')).toBe('?? mine.txt');
  });

  it('finishes what a ship that was killed half way had begun', () => {
    fromBrowser('shared.txt', lines({ 15: 'theirs' }));
    put('other.txt', 'half done\n');
    // Killed after main moved and before the files followed.
    const from = git(here, 'rev-parse', 'main');
    git(here, 'fetch', '-q');
    const to = git(here, 'rev-parse', 'origin/main');
    put('.git/ship/journal.json', JSON.stringify({ from, to, snaps: {} }));
    git(here, 'update-ref', 'refs/heads/main', to);
    put('mine.txt', 'mine\n');
    expect(ship('Add mine (B2)', 'mine.txt')).toMatchObject({ ok: true });
    expect(read('shared.txt')).toBe(lines({ 15: 'theirs' }));
    expect(git(here, 'status', '--short')).toBe('M other.txt');
    expect(git(here, 'show', '--name-only', '--format=', 'origin/main')).toBe('mine.txt');
  });

  it('brings in and publishes a commit made by hand', () => {
    put('hand.txt', 'by hand\n');
    git(here, 'add', 'hand.txt');
    git(here, 'commit', '-qm', 'By hand', '--', 'hand.txt');
    fromBrowser('notes.md', 'note\n');
    put('mine.txt', 'mine\n');
    expect(ship('Add mine (B2)', 'mine.txt')).toMatchObject({ ok: true });
    for (const path of ['hand.txt', 'notes.md', 'mine.txt']) expect(online(path)).toBeTruthy();
    expect(git(here, 'status', '--short')).toBe('');
  });

  it('ships 120 files with no more calls to git than a few files need, whatever they are called', () => {
    const names = Array.from({ length: 116 }, (_, i) => `many/file ${i}.txt`).concat('many/\u8857.txt', 'many/a "b".txt', 'many/link');
    for (const name of names.slice(0, -1)) put(name, `${name}\n`);
    symlinkSync('file 1.txt', join(here, 'many/link'));
    const bytes = Buffer.from([0, 10, 13, 10, 255, 0, 10]);
    writeFileSync(join(here, 'many/raw.dat'), bytes);
    chmodSync(join(here, 'many/file 2.txt'), 0o755);
    rmSync(join(here, 'other.txt'));
    const trace = join(home, 'trace.txt');
    const done = spawnSync(process.execPath, [join(TOOLS, 'ship.mjs'), '-m', 'Add many (B2)', '--', ...names, 'many/raw.dat', 'other.txt'],
      { cwd: here, encoding: 'utf8', env: { ...process.env, GIT_TRACE: trace } });
    expect(done.stdout + done.stderr).toContain('Pushed as');
    const calls = readFileSync(trace, 'utf8').split('\n').filter((line) => line.includes('trace: built-in: git')).map((line) => line.split('built-in: git ')[1].slice(0, 60));
    expect(calls.length, calls.join('\n')).toBeLessThan(80);
    expect(git(here, 'status', '--short')).toBe('');
    git(browser, 'pull', '-q');
    for (const name of names.slice(0, -1)) expect(read(name, browser)).toBe(`${name}\n`);
    expect(readFileSync(join(browser, 'many/raw.dat'))).toEqual(bytes);
    expect(git(here, 'ls-tree', 'origin/main', 'many/link', 'many/file 2.txt').split('\n').map((line) => line.slice(0, 6))).toEqual(['100755', '120000']);
    expect(existsSync(join(browser, 'other.txt'))).toBe(false);
  });

  it('ships 60 files of 20 MB in all', () => {
    const names = Array.from({ length: 60 }, (_, i) => `big/${i}.ktx2`);
    mkdirSync(join(here, 'big'));
    for (const name of names) writeFileSync(join(here, name), randomBytes(340_000));
    expect(ship('Add big files (L2)', ...names).said).toContain('Pushed as');
    expect(git(here, 'status', '--short')).toBe('');
    git(browser, 'pull', '-q');
    for (const name of names) expect(readFileSync(join(browser, name)).equals(readFileSync(join(here, name)))).toBe(true);
  });

  it('ends a ship whose git hangs, tells the next who holds the lock, and the next one lands', async () => {
    const real = execFileSync('which', ['git'], { encoding: 'utf8' }).trim(), bin = join(home, 'bin');
    put('git', `#!/bin/sh\ncase "$*" in *"push --quiet"*) exec sleep 600;; esac\nexec ${real} "$@"\n`, bin);
    chmodSync(join(bin, 'git'), 0o755);
    put('stuck.txt', 'stuck\n');
    put('mine.txt', 'mine\n');
    const stuck = spawn(process.execPath, [join(TOOLS, 'ship.mjs'), '-m', 'Add stuck (L2)', '--', 'stuck.txt'],
      { cwd: here, env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, SHIP_LIMIT: '12' } });
    let said = '';
    stuck.stderr.on('data', (some) => { said += some; });
    const ended = new Promise((done) => { stuck.on('close', done); });
    const holds = () => existsSync(join(here, '.git/ship')) && readdirSync(join(here, '.git/ship')).some((file) => file.startsWith('ship.holder.'));
    await expect.poll(holds, { timeout: 60_000 }).toBe(true);
    const next = ship('Add mine (B2)', 'mine.txt');
    expect(next.said).toMatch(/Waiting for the ship lock, you are next\. Now: process \d+, since [\d:]+, "Add stuck \(L2\)"/);
    expect(next.said).toContain('Pushed as');
    await ended;
    expect(said).toContain('ship again');
    expect(git(here, 'status', '--short')).toBe('?? stuck.txt');
    expect(ship('Add stuck (L2)', 'stuck.txt').ok).toBe(true);
  });

  it('deletes a named file, and passes a deletion on', () => {
    rmSync(join(here, 'other.txt'));
    expect(ship('Delete other (B2)', 'other.txt')).toMatchObject({ ok: true });
    expect(git(here, 'ls-tree', '--name-only', 'origin/main', 'other.txt')).toBe('');
    git(browser, 'pull', '-q');
    git(browser, 'rm', '-q', 'shared.txt');
    git(browser, 'commit', '-qm', 'Delete shared');
    git(browser, 'push', '-q');
    put('mine.txt', 'mine\n');
    ship('Add mine (B2)', 'mine.txt');
    expect(existsSync(join(here, 'shared.txt'))).toBe(false);
  });

  // Put together here, so that this file can itself be shipped.
  const at = '@', slash = '/';
  it.each([
    ['a machine path', 'bad.md', `see ${slash}Users${slash}somebody${slash}notes.txt\n`],
    ['an e-mail address', 'bad.md', `write to pat${at}quillfeather.org\n`],
    ['a private network address', 'bad.md', `open http://192.${168}.1.20:8080\n`],
    ['a private name', 'bad.md', 'Ask Quillfeather about it\n'],
    ['does not parse', 'bad.json', '{ "a": \n'],
    ['does not parse', 'bad.mjs', 'const a = ;\n'],
    ['The limit is 2 MB', 'bad.bin', 'x'.repeat(2_000_001)],
    ['error TS2322', 'src/bad.ts', 'export const b: number = "two";\n'],
    ['only people edit this file', 'AGENTS.md', 'new rule\n'],
  ])('refuses %s in %s', (why, path, text) => {
    put(path, text);
    const before = git(here, 'rev-parse', 'origin/main');
    const done = ship('Add something bad (B2)', path);
    expect(done.said).toContain(why);
    expect(done.ok).toBe(false);
    git(here, 'fetch', '-q');
    expect(git(here, 'rev-parse', 'origin/main')).toBe(before);
    expect(read(path)).toBe(text);
  });

  it('checks before the lock: a type mistake is refused without ever holding it', async () => {
    put('src/a.ts', 'export const a: number = "one";\n');
    const holder = spawn(process.execPath, ['--input-type=module', '-e', `import { withLock } from ${JSON.stringify(join(TOOLS, 'ship/repo.mjs'))}; await withLock('ship', () => new Promise((done) => setTimeout(done, 60000)));`], { cwd: here, stdio: 'ignore' });
    try {
      mkdirSync(join(here, '.git/ship'), { recursive: true }); for (let i = 0; i < 100 && !readdirSync(join(here, '.git/ship')).some((name) => name.startsWith('ship.holder.')); i++) await new Promise((next) => setTimeout(next, 100));
      const done = ship('Change a (B2)', 'src/a.ts'); expect(done.ok).toBe(false); expect(done.said).toMatch(/src\/a\.ts\(1,14\): error TS2322/); expect(done.said).not.toMatch(/Waiting for the ship lock/);
    } finally { holder.kill('SIGKILL'); }
  }, 60_000);
  it('goes in the order of asking, past a place whose process is gone, and the public game\'s fault first', async () => {
    // ('a' holds the lock until all the others stand in the line, however slowly they start)
    const lock = (what: string, env = {}) => spawn(process.execPath, ['--input-type=module', '-e', `import { appendFileSync, existsSync } from 'node:fs'; import { myTurn, withLock } from ${JSON.stringify(join(TOOLS, 'ship/repo.mjs'))};
      await withLock('ship', async () => { appendFileSync('order.txt', '${what} '); while ('${what}' === 'a' && !existsSync('go')) await new Promise((next) => setTimeout(next, 50)); }, () => {}, { turn: myTurn() });`], { cwd: here, stdio: 'ignore', env: { ...process.env, SHIP_FIRST: '', ...env } });
    const turns = () => { try { return readdirSync(join(here, '.git/ship')).filter((name) => name.startsWith('ship.turn.') && !/-(?:999999|1)$/.test(name)).length; } catch { return 0; } };
    const until = async (is: () => boolean) => { for (let i = 0; i < 1500 && !is(); i++) await new Promise((next) => setTimeout(next, 20)); expect(is()).toBe(true); };
    const all = [lock('a')]; await until(() => existsSync(join(here, 'order.txt')));
    // (one whose process is gone, and one whose number another program has now)
    put('.git/ship/ship.turn.1-1-999999', ''); put('.git/ship/ship.turn.1-1-1', ''); utimesSync(join(here, '.git/ship/ship.turn.1-1-1'), 1, 1);
    for (const [i, what] of ['b', 'c', 'd'].entries()) { all.push(lock(what)); await until(() => turns() === i + 1); }
    all.push(lock('first', { SHIP_FIRST: '1' })); await until(() => turns() === 4); put('go', '');
    await Promise.all(all.map((one) => one.exitCode !== null || new Promise((done) => one.on('close', done))));
    expect(read('order.txt')).toBe('a first b c d '); expect(turns()).toBe(0);
  }, 120_000);
  it('knows what the server has and this folder has not yet', () => {
    fromBrowser('src/a.ts', 'export const b: number = 1;\n'); put('src/c.ts', "import { a } from './a';\nexport const c = a;\n");
    const done = ship('Add c (B2)', 'src/c.ts'); expect(done.ok).toBe(false); expect(done.said).toMatch(/src\/c\.ts\(1,10\): error/);
  }, 60_000);
  it('notes how long the lock was held, and whether the types were looked at again', () => {
    fromBrowser('src/far.ts', 'export const far = 1;\n'); put('src/d.ts', 'export const d = 1;\n'); expect(ship('Add d (B2)', 'src/d.ts').ok).toBe(true);
    const last = JSON.parse(read('.git/ship/times.txt').trim().split('\n').at(-1)!); expect(last.again).toBe('none'); expect(last.held).toBeGreaterThan(0); expect(last.landed).toMatch(/^[0-9a-f]{8}$/);
  }, 60_000);
  it('does not blame a helper for a type mistake that was on main already', () => {
    fromBrowser('src/broken.ts', 'export const b: number = "two";\n');
    put('src/good.ts', 'export const good = 1;\n');
    expect(ship('Add good (B2)', 'src/good.ts')).toMatchObject({ ok: true, said: expect.stringContaining('main already had 1 type mistakes') });
  });

  it.each([['Add mine', 'ends with the row'], ['adds mine (B2)', 'starts with a verb']])('refuses the subject "%s"', (subject, why) => {
    put('mine.txt', 'mine\n');
    expect(ship(subject, 'mine.txt')).toMatchObject({ ok: false, said: expect.stringContaining(why) });
  });

  it('refuses a file on the ignore list', () => {
    put('.vite/a.txt', 'a\n');
    put('mine.txt', 'mine\n');
    expect(ship('Add both (B2)', 'mine.txt', '.vite/a.txt').said).toContain('.vite/a.txt is on the ignore list');
  });

  it('refuses a folder', () => {
    expect(ship('Add a folder (B2)', 'src')).toMatchObject({ ok: false, said: expect.stringContaining('is a folder') });
  });

  it('takes in the owner\'s word first: pause starts no row, stop still lands the commit', () => {
    const mayStart = () => spawnSync(process.execPath, [join(TOOLS, 'may-start.mjs'), 'B6'], { cwd: here, encoding: 'utf8' });
    const table = (state: string) => `| Row | Work | Needs | Look | State |\n|--|--|--|--|--|\n| B6 | Slopes | – | – | ${state} |\n`;
    fromBrowser(PLAN, table('Waits'));
    expect(mayStart()).toMatchObject({ status: 1, stdout: expect.stringContaining('marked Waits') });
    fromBrowser(PLAN, table('Open'));
    expect(mayStart().status).toBe(0);
    fromBrowser('project/OWNER.md', 'Pause\n\n# Owner\n');
    expect(mayStart()).toMatchObject({ status: 1, stdout: expect.stringContaining('PAUSE') });
    fromBrowser('project/OWNER.md', '**stop**, please\n');
    put('mine.txt', 'mine\n');
    expect(ship('Add mine (B2)', 'mine.txt')).toMatchObject({ ok: true, said: expect.stringContaining('THE OWNER SAYS STOP') });
    expect(online('mine.txt')).toBe('mine');
    expect(online('project/OWNER.md')).toContain('stop');
  });
});
