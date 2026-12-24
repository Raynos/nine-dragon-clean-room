// Pictures of what is on main, drawn on one of GitHub's machines (draw.yml, tools/draw.mjs) instead of in the line here. About 4 min, and 1 to 2 more for each picture after the first.
//   node tools/draw-there.mjs page='/one/?city=city&hud=0' at=west-market/stop go=1 shot=/path/a.png        the steps of tools/stills.mjs, without press= and save=
//   node tools/draw-there.mjs commit=4c1d8c84 page=...                                                      the game of that commit
//   node tools/draw-there.mjs walk=dyers-hall page=...                                                      with what that walk opens or sets for itself (its opens, sets and reads): a street that is still shut
// stills.mjs does the same by itself for a wish with main=1 while many wait. At most three at once, and none while GitHub lets others of ours wait: publishing and tests go first.
// The repo is public, and so are the wish, its log and the pictures (for a day): files are only called 1, 2, 3 there, and what leaves is looked through with the rules every push goes
// through (ship/checks/private.mjs). A script of yours (js=) may go too, but only from here, where you ask for GitHub yourself: with main=1 none does. It runs in the page and nowhere else.
// The job takes only what this tool sent: one started by hand ends at once.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import privacy from './ship/checks/private.mjs';

const MOST = 3, RUNS = 'repos/{owner}/{repo}/actions/runs', run = promisify(execFile), rest = (s) => new Promise((done) => { setTimeout(done, s * 1000); });
const gh = async (...args) => (await run('gh', args, { cwd: resolve(import.meta.dirname, '..'), maxBuffer: 1 << 28 })).stdout.trim();
/** GitHub may not answer once: that ends nothing. Nor does it that all of us together have asked too often: that is over within the hour */
const asks = async (...args) => { for (let i = 0, full = 0; ; i++) try { return await gh(...args); } catch (e) { if (/rate limit/i.test(`${e.stderr ?? ''} ${e.message}`) && full++ < 40) { i--; await rest(90 + 30 * Math.random()); continue; } if (i === 4) throw e; await rest(15); } };

/** The wish as GitHub gets it, and where its pictures go here; or why it has to be taken here. Everybody can read it there: nothing of this Mac may be in it. `address`: its page's, whole, `port` that of the server for everybody, `js`: may a script of his own go */
export function thereOf(wish, address, port, js = false) {
  const url = new URL(address); if (!['localhost', '127.0.0.1'].includes(url.hostname) || Number(url.port) !== Number(port) || !/^\/one\/?$/.test(url.pathname)) return { no: 'only the game itself, from the server for everybody' };
  for (const [k, v] of url.searchParams) if (!/^[\w-]+$/.test(k) || !/^[\w.,-]*$/.test(v)) return { no: `${k}= in its address may be something of this Mac` };
  const own = wish.steps.find(([what]) => !['at', 'look', 'beat', 'go', 'wait', 'shot', ...(js ? ['js'] : [])].includes(what)); if (own || wish.save) return { no: `${own ? own[0] : 'save'}= stays here` };
  const files = [], there = { page: `/one/${url.search}`, view: wish.view, steps: wish.steps.map(([what, how]) => (what === 'shot' ? [what, String(files.push(how))] : [what, how])) }, wrong = unfit(JSON.stringify(there));
  return wrong.length ? { no: `it ${wrong.join(', ')}, and everybody can read it there` } : { files, wish: there };
}
/** a walk's name, and nothing else */ const WALK = /^[a-z0-9][a-z0-9-]*$/;
/** what may not be read by everybody in it */ const unfit = (text) => privacy([{ path: 'wish', to: true, text, before: () => '' }]).map((line) => line.replace(/^wish:\d+: |\.$/g, ''));
/** the mark of a wish that this tool has looked through. It keeps nobody out who wants in: it stops who starts the job by hand without thinking of the check */ const seal = (text) => createHash('sha256').update(`looked through: ${text}`).digest('hex');
export const sealed = (wish) => { const text = JSON.stringify(wish); return { wish: text, checked: seal(text) }; };
/** In the job, before anything is drawn. Gives why the wish is refused, or '' */
export const refusedThere = ({ wish = '', checked = '' }) => { if (checked !== seal(wish)) return 'This was not started by tools/draw-there.mjs, which looks through what everybody can read here. Use that.'; const { walk } = JSON.parse(wish); if (walk !== undefined && !WALK.test(walk)) return 'There is no walk of that name.'; const wrong = unfit(wish); return wrong.length ? `The wish ${wrong.join(', ')}.` : ''; };
/** is there room for one more of ours? */
export async function roomThere() {
  const all = JSON.parse(await gh('api', `${RUNS}?per_page=60`, '--jq', '[.workflow_runs[] | select(.status != "completed") | {name, status}]'));
  return all.filter((r) => r.name.startsWith('Draw')).length < MOST && !all.some((r) => r.status === 'queued' && !/^(Draw|Walk)/.test(r.name));
}
/** gives what the machine said, and puts the pictures where they were asked for */
export async function drawsThere({ wish, files }, commit = 'main') {
  const sha = await asks('api', `repos/{owner}/{repo}/commits/${commit}`, '--jq', '.sha'), is = sealed(wish), url = await gh('workflow', 'run', 'draw.yml', '-f', `wish=${is.wish}`, '-f', `checked=${is.checked}`, '-f', `commit=${sha}`), id = url.split('/').at(-1); if (!/^\d+$/.test(id)) throw new Error('gh does not say which run it is');
  console.log(`GitHub draws it, from ${sha.slice(0, 8)} on main (what is not pushed is not in it): ${url}`); await rest(15);
  let job; do { await rest(45); [job] = JSON.parse(await asks('api', `${RUNS}/${id}/jobs`)).jobs; } while (job?.status !== 'completed');
  const said = (await asks('api', '--allow-escape-sequences', `repos/{owner}/{repo}/actions/jobs/${job.id}/logs`)).split('\n').map((l) => l.replace(/^\S+Z /, '')).filter((l) => /^ *\d+\.\d |^##\[error\](?!Process)/.test(l)); if (job.conclusion !== 'success') throw new Error(`GitHub did not manage it (${job.conclusion}): ${said.slice(-3).join(' | ') || 'it did not come to the pictures'}`);
  const box = mkdtempSync(join(tmpdir(), 'nine-dragon-drawn-')); try {
    await asks('run', 'download', id, '-n', 'pictures', '-D', box);
    for (const [i, file] of files.entries()) { mkdirSync(dirname(file), { recursive: true }); const from = join(box, `${i + 1}.png`); if (/\.png$/.test(file)) copyFileSync(from, file); else await run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '88', from, '--out', file]); }
  } finally { rmSync(box, { recursive: true, force: true }); }
  return [...said, ...files];
}

if (import.meta.main && process.argv[2] === '--takes') {
  // (the job's own first step: the wish comes from the file GitHub lays down, not through a line of the shell, and is not in the log)
  const { inputs } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')), no = refusedThere(inputs); if (no) { console.log(`::error::${no}`); process.exit(1); } writeFileSync(process.argv[3], inputs.wish); console.log('looked through');
} else if (import.meta.main) {
  /* (only here: stills.mjs itself asks this file while it runs, and the two would wait for each other) */ const { addressOf, noteThere, wishOf } = await import('./stills.mjs'), port = process.env.PAGES_PORT ?? 47353;
  const words = process.argv.slice(2), commit = words.find((w) => w.startsWith('commit='))?.slice(7), walk = words.find((w) => w.startsWith('walk='))?.slice(5); let is, wish;
  try { wish = wishOf(words.filter((w) => !/^(commit|walk)=/.test(w))); is = thereOf(wish, addressOf(wish.page), port, true); if (is.no) throw new Error(is.no); if (walk !== undefined) { if (!WALK.test(walk) || !existsSync(join(import.meta.dirname, 'walks', `${walk}.mjs`))) throw new Error(`there is no walk ${walk}`); is.wish.walk = walk; } } catch (e) { console.error(e.message); process.exit(2); }
  for (let said = false; ; said = true) {
    if (await roomThere().catch(() => false)) try { console.log((await drawsThere(is, commit)).join('\n')); noteThere(wish, 'asked', true); break; } catch (e) { /* (somebody else was quicker by a second) */ if (!/No room for this one/.test(e.message)) { noteThere(wish, 'asked', false, e.message); console.error(e.message); process.exit(1); } }
    if (!said) console.log('GitHub is full with ours: this one waits for its turn.'); await rest(30 + 30 * Math.random());
  }
}
