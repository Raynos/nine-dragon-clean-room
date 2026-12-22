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
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { ownerWord, sayOwner } from './ship/owner.mjs';
import { Refused, buildTree, changes, git, heldFiles, named, publish, blobSizes, readBlobs, root, serverIn, sides, sleep, takeIn, tip, withLock, writeOut } from './ship/repo.mjs';
import { sayRed } from './ship/red.mjs';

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

/** Every change this push would publish, including commits made here by hand and not pushed yet. */
async function check(base, tree, text) {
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
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.mjs')).sort()) {
    const { default: run } = await import(join(folder, file));
    wrong.push(...await run(file === 'private.mjs' ? [...changed, words] : changed, { root, tree, base, writeOut, say, git }));
  }
  if (wrong.length) throw new Refused(`Refused. Nothing was committed.\n${wrong.slice(0, 40).map((line) => `  ${line}`).join('\n')}`);
}

async function ship() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    message: { type: 'string', short: 'm', multiple: true, default: [] },
    'dry-run': { type: 'boolean' }, 'take-in': { type: 'boolean' }, 'joined-by-hand': { type: 'boolean' }, sides: { type: 'string', multiple: true },
  } });
  if (values.sides) { for (const path of named([...values.sides, ...positionals])) say(sides(path)); return; }
  if (values['take-in']) {
    await withLock('ship', () => takeIn(say), say, { what: 'taking in the server\'s commits', limit: LIMIT });
    return finish();
  }
  const text = message(values.message);
  const files = named(positionals);
  await withLock('ship', async () => {
    for (let round = 1, refusals = 0; ; round++) {
      const base = takeIn(say);
      const { tree, snaps, joined } = buildTree(base, files, { byHand: values['joined-by-hand'] });
      const mine = new Set(changes(base, tree).map(({ path }) => path));
      for (const path of files.filter((name) => !mine.has(name))) say(`${path}: already on main as it is.`);
      if (!mine.size) { say('Nothing to commit.'); return; }
      // This does not wait for the timing lock: everybody would wait with it, for a few seconds' work.
      await check(base, tree, text);
      if (values['dry-run']) { say(`Every check passed for ${[...mine].join(', ')}. Nothing was committed.`); return; }
      const { commit, why, moved } = publish(base, tree, text, snaps, (hash) => {
        landed = hash.slice(0, 8);
        say(`Pushed as ${landed}: ${[...mine].join(', ')}`);
      });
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
  }, say, { what: `"${text.split('\n')[0]}"`, limit: LIMIT });
  finish();
}

function finish() {
  const held = heldFiles();
  if (held.length) say(`Changed on the server and here, so left alone until their owner ships them: ${held.join(', ')}\nShip such a file with this tool, never with git commit: that would undo the server's side. Both sides: node tools/ship.mjs --sides <file>`);
  sayOwner(ownerWord(tip()), say);
  sayRed(say);
}

try { await ship(); } catch (error) {
  if (landed) console.error(`Your commit ${landed} is on the server, so do not ship it again. Tidying up here failed, and the next ship does that. Tell the lead:\n${error.stack}`);
  else {
    if (!(error instanceof Refused) && error.code !== 'ERR_PARSE_ARGS_UNKNOWN_OPTION') throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
