// The only way to commit. Commits exactly the files you name, checks them, and publishes to main.
//
//   node tools/ship.mjs -m "Refuse houses that step out past their foot (B4a)" -- tools/a.mjs tests/a.test.ts
//
//   -m "..."            the subject: a plain sentence, starting with a verb and ending with the row.
//                       A second -m adds a paragraph
//   --dry-run           run every check, commit nothing
//   --take-in           only bring in the server's commits
//   --joined-by-hand    you have put the server's changes into your file yourself
//   --sides <file>      what the server changed in a file you are working on, and what you changed
//
// Files somebody else is working on are never read, committed or changed. Checks are found by
// folder: every tools/ship/checks/*.mjs is run on every commit.
import { appendFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { ownerWord, sayOwner } from './ship/owner.mjs';
import { Busy, Refused, buildTree, changes, fetch, git, heldFiles, myTurn, named, own, publish, blobSizes, readBlobs, root, serverIn, sides, sleep, takeIn, tip, withLock, writeOut } from './ship/repo.mjs';
import { sayLeans } from './ship/leans.mjs';
import { sayRed } from './ship/red.mjs';
import { related } from './ship/related.mjs';

const say = (line) => console.log(line);
/** Nobody may keep the others waiting longer than this, in seconds. */
const LIMIT = Number(process.env.SHIP_LIMIT ?? 300);
/** The commit, once it is on the server. */
let landed = '';

function message(parts) {
  const subject = parts[0]?.trim() ?? '';
  const wrong = [];
  if (!subject) throw new Refused('Say what the commit does: -m "Refuse houses that step out past their foot (B4a)"');
  if (/\n/.test(subject) || subject.length > 100) wrong.push('The subject is one line of at most 100 letters.');
  if (!/^[A-Z][a-z]+ /.test(subject)) wrong.push('The subject is a plain sentence that starts with a verb, such as "Refuse ...".');
  if (!/ \((?:[A-Z]\d+[a-z]?(?:, ?[A-Z]\d+[a-z]?)*|plan)\)$/.test(subject)) wrong.push('The subject ends with the row, such as (B4a). For the lead\'s own papers, (plan).');
  if (/co-authored-by/i.test(parts.join('\n'))) wrong.push('No co-author line.');
  if (wrong.length) throw new Refused(wrong.join('\n'));
  const ends = ['Assisted-by: Claude:claude-opus-5-6'];
  const session = process.env.CLAUDE_CODE_BRIDGE_SESSION_ID;
  if (/^session_\w+$/.test(session ?? '')) ends.push(`Claude-Session: https://claude.ai/code/${session}`);
  const body = parts.slice(1).join('\n\n').split('\n').filter((line) => !/^(Assisted-by|Claude-Session):/.test(line)).join('\n').trim();
  return [subject, body, ends.join('\n')].filter(Boolean).join('\n\n') + '\n';
}

const CHECKS = readdirSync(join(import.meta.dirname, 'ship/checks')).filter((name) => name.endsWith('.mjs')).sort();

/** Pictures are most of the repository, and no check opens them. The same for all checks: one of them wanted these and the next did not, so 168 MB went to and fro at every commit. */
const PICTURES = ['docs/mockups'];

/** Every change this push would publish, including commits made here by hand and not pushed yet. `folder`: where the commit is written out. `without`: checks that have passed already. */
async function check(base, tree, text, folderOfTree, without = []) {
  let there = '';
  const out = (which, folder) => { if (there !== which) { writeOut(which, folder, PICTURES); there = which; } return folder; };
  const all = changes(serverIn(base), tree);
  const sizes = blobSizes(all.filter(({ to }) => to).map(({ to }) => to.sha));
  const blobs = readBlobs([...sizes].filter(([, size]) => size < 20e6).map(([sha]) => sha));
  const olds = readBlobs(all.filter(({ from }) => from).map(({ from }) => from.sha));
  const changed = all.map(({ path, from, to }) => {
    const bytes = () => blobs.get(to.sha) ?? readBlobs([to.sha]).get(to.sha);
    const size = to ? sizes.get(to.sha) : 0;
    const start = to && size < 20e6 ? bytes() : null;
    return { path, from, to, size, bytes, text: start && !start.subarray(0, 8000).includes(0) ? start.toString('utf8') : null,
      before: () => (from ? olds.get(from.sha).toString('utf8') : null) };
  });
  const words = { path: 'the commit message', to: true, size: 0, text, before: () => null };
  const folder = join(import.meta.dirname, 'ship/checks');
  const wrong = [];
  for (const file of CHECKS.filter((name) => !without.includes(name))) {
    const { default: run } = await import(join(folder, file));
    wrong.push(...await run(file === 'private.mjs' ? [...changed, words] : changed, { root, tree, base, folder: folderOfTree, writeOut: out, say, git }));
  }
  if (wrong.length) throw new Refused(`Refused. Nothing was committed.\n${wrong.slice(0, 40).map((line) => `  ${line}`).join('\n')}`);
}

/** What a push would publish, as one word for each file: the same words, the same checks. */
const published = (base, tree) => changes(serverIn(base), tree).map(({ path, to }) => `${path} ${to?.sha} ${to?.mode}`).sort().join('\n');

/** Every check, before the lock, on the server's newest state: a type check takes 6 to 40 seconds here, and everybody else would wait for it. Two at once, in the order of asking.
 *  Gives what it stood on, or null when there is something that only the lock can settle. */
async function early(files, text, byHand, turn) {
  const work = (place) => async () => {
    let base = tip(), tree;
    // (when the server changed one of these very files, only the lock can join the two. What is wrong with taking the files together is said there too, where main stands still)
    try {
      const server = fetch();
      if (serverIn(base) === base) { if (changes(base, server).some(({ path }) => files.includes(path))) return null; base = server; }
      ({ tree } = buildTree(base, files, { byHand }));
    } catch { return null; }
    if (tree === git(['rev-parse', `${base}^{tree}`])) return null;
    await check(base, tree, text, join(root, `.vite/ship/early-${place}`));
    return { base, tree, published: published(base, tree) };
  };
  // (the first in line takes whichever place is free, and holds the line only until he has one)
  let done; const place = await withLock('early', async () => {
    for (;;) for (const n of [0, 1]) {
      const started = await new Promise((yes, no) => { done = withLock(`early-${n}`, async () => { yes(true); await new Promise(setImmediate); return work(n)(); }, say, { patience: 0.01, limit: LIMIT }); done.catch((error) => (error instanceof Busy ? yes(false) : no(error))); });
      if (started) return n; sleep(50);
    }
  }, say, { turn });
  return place === undefined ? null : done;
}

/** The checks that need no second look under the lock. What was right for these files stays right unless something that came since has to do with them. */
function stillRight(before, base, tree) {
  if (!before || before.published !== published(base, tree)) return [];
  if (before.tree === tree) return CHECKS;
  // (a check that is not named here is new, and nobody has said yet what it depends on: it looks again)
  const all = ['epic.mjs', 'files.mjs', 'found.mjs', 'links.mjs', 'looks.mjs', 'private.mjs', 'script.mjs', 'talks.mjs', 'types.mjs', 'zone.mjs'].filter((name) => CHECKS.includes(name));
  const came = changes(git(['rev-parse', `${before.base}^{tree}`]), git(['rev-parse', `${base}^{tree}`])), any = (sign) => came.some(({ path }) => sign.test(path)), again = new Set();
  if (came.some(({ to }) => !to)) again.add('links.mjs');
  if (any(/^project\//)) again.add('looks.mjs');
  if (any(/^(?:story|districts|docs\/research)\/|^src\/(?:talk|zone)\/|^tools\//)) for (const name of ['script.mjs', 'talks.mjs', 'zone.mjs']) again.add(name);
  if (related(changes(before.base, before.tree), came, readBlobs)) for (const name of ['found.mjs', 'types.mjs']) again.add(name);
  return all.filter((name) => !again.has(name));
}

/** How long each push held the lock, and for what, in milliseconds: .git/ship/times.txt. One that was ended on its way leaves times.<process>.json behind, up to its last step. */
function noteTimes(times, done = false) {
  const now = join(own, `times.${process.pid}.json`), line = JSON.stringify({ at: new Date().toISOString().slice(0, 19), ...times });
  try { if (done) { appendFileSync(join(own, 'times.txt'), `${line}\n`); rmSync(now, { force: true }); } else writeFileSync(now, line); } catch { /* it is only a note */ }
}

async function ship() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    message: { type: 'string', short: 'm', multiple: true, default: [] },
    'dry-run': { type: 'boolean' }, 'take-in': { type: 'boolean' }, 'joined-by-hand': { type: 'boolean' }, sides: { type: 'string', multiple: true },
  } });
  if (values.sides) { for (const path of named([...values.sides, ...positionals])) say(sides(path)); return; }
  if (values['take-in']) {
    await withLock('ship', () => takeIn(say), say, { what: 'taking in the server\'s commits', limit: LIMIT, turn: myTurn() });
    return finish();
  }
  const text = message(values.message);
  const files = named(positionals);
  const began = Date.now(), turn = myTurn(began), before = await early(files, text, values['joined-by-hand'], turn), times = { early: Date.now() - began }, asked = Date.now();
  await withLock('ship', async () => {
    const from = Date.now(); times.waited = from - asked; process.once('exit', () => noteTimes({ ...times, landed }, true)); noteTimes(times);
    for (let round = 1, refusals = 0; ; round++) {
      let at = Date.now(); const lap = (name) => { times[name] = (times[name] ?? 0) + Date.now() - at; at = Date.now(); times.held = at - from; noteTimes(times); };
      const base = takeIn(say, { fetched: round === 1 && !!before }); lap('takeIn');
      const { tree, snaps, joined } = buildTree(base, files, { byHand: values['joined-by-hand'] });
      const mine = new Set(changes(base, tree).map(({ path }) => path));
      for (const path of files.filter((name) => !mine.has(name))) say(`${path}: already on main as it is.`);
      if (!mine.size) { say('Nothing to commit.'); return; }
      // This does not wait for the timing lock: everybody would wait with it, for a few seconds' work.
      lap('tree'); const right = stillRight(before, base, tree); times.again = right.length === CHECKS.length ? 'none' : right.length ? 'some' : 'all';
      if (right.length < CHECKS.length) await check(base, tree, text, join(root, '.vite/ship/tree'), right); lap('check');
      if (values['dry-run']) { say(`Every check passed for ${[...mine].join(', ')}. Nothing was committed.`); return; }
      const { commit, why, moved } = publish(base, tree, text, snaps, (hash) => {
        landed = hash.slice(0, 8);
        say(`Pushed as ${landed}: ${[...mine].join(', ')}`);
      });
      lap('push');
      if (!commit) {
        // Losing a race is normal: take in what won and go again. A server that turns down the newest
        // base three times means it.
        if (!moved) refusals++;
        if (refusals === 3 || round === 12) throw new Refused(`The server would not take it. Nothing was committed and your files are as they were. Tell the lead.\n${why}`);
        sleep(500 * refusals);
        continue;
      }
      for (const path of joined) say(`${path}: joined with a change that was already on the server. Read it again.`);
      return;
    }
  }, say, { what: `"${text.split('\n')[0]}"`, limit: LIMIT, turn });
  finish();
}

function finish() {
  const held = heldFiles();
  if (held.length) say(`Changed on the server and here, so left alone until their owner ships them: ${held.join(', ')}\nShip such a file with this tool, never with git commit: that would undo the server's side. Both sides: node tools/ship.mjs --sides <file>`);
  sayOwner(ownerWord(tip()), say);
  sayRed(say); if (landed) sayLeans(landed, root, say);
}

try { await ship(); } catch (error) {
  if (landed) console.error(`Your commit ${landed} is on the server, so do not ship it again. Tidying up here failed, and the next ship does that. Tell the lead:\n${error.stack}`);
  else {
    if (!(error instanceof Refused) && error.code !== 'ERR_PARSE_ARGS_UNKNOWN_OPTION') throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
