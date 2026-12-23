// Whose commit turned the server's tests red? Takes the newest finished run of tests.yml. Each red test file is tried on main as it is now, and then on the
// commits between the last run that had it green and the next one, halving them each time. Prints the test, what it says, the commit and its row.
//
//   node tools/whose-red.mjs --there      on a machine of GitHub's (whose-red.yml), which has nothing else to do, as when the tests ran: this is the one to use.
//                                         It waits for the answer and prints it. Exit 1 when somebody has to mend something
//   node tools/whose-red.mjs              here: each try waits its turn in the line for memory, and a crowded Mac makes tests red that are not
//   node tools/whose-red.mjs --only ship  only the test files with that in their name
//   node tools/whose-red.mjs --list       only what is red, and since which run. Nothing is tried
//
// The commits are written out into .vite/red/tree, so nobody's files are touched. What has been tried is remembered in .vite/red/, and not tried again.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** so many finished runs back is a green one looked for */ const BACK = 25;
/** s: a try that takes longer says nothing */ const LONG = process.env.CI ? 600 : 170;

/** The red tests in a job's log: [{ file, name, says }]. `name` is empty when the whole file did not start. And the lines of the type checker */
export function redsOf(log) {
  const lines = log.split('\n').map((l) => l.replace(/^\S+Z /, '').replace(/\x1b\[[0-9;]*m/g, '').trimEnd()), red = new Map(), types = new Set();
  for (const [i, line] of lines.entries()) {
    if (/^\S+\(\d+,\d+\): error TS\d+/.test(line)) types.add(line);
    const m = /^ FAIL {1,2}(tests\/\S+?\.test\.ts)(?: > (.*)| \[.*\])?$/.exec(line); if (!m) continue; const [, file, name = ''] = m, key = `${file} > ${name}`;
    // (several tests with the same fault stand over it one under the other)
    if (!red.has(key)) red.set(key, { file, name, says: lines.slice(i + 1, i + 12).find((l) => /^\w*(?:Error|Exception)\b|^Assertion/.test(l)) ?? '' });
  }
  return { tests: [...red.values()], types: [...types] };
}
/** too slow is another fault than the one that is looked for */
const SLOW = /timed out in \d+ ?ms/i;
/** a name as vitest's JSON has it. (Its -t wants the ` > ` between a group and its test, as the log has it) */
const plain = (name) => name.replaceAll(' > ', ' ').trim();
/** The first red one of `commits`, oldest first, the last of which is red and all before them green: halving. `tries(i)` says red, green or null (it can't say).
 *  Gives { from, to }: the first red one is after `from` (-1: before them all) and `to` at the latest */
export async function firstRed(commits, tries) {
  let from = -1, to = commits.length - 1; const mute = new Set();
  while (to - from > 1) {
    const between = Array.from({ length: to - from - 1 }, (_, i) => from + 1 + i).filter((i) => !mute.has(i)), at = between[between.length >> 1]; if (at === undefined) break;
    const is = await tries(at); if (is === 'red') to = at; else if (is === 'green') from = at; else mute.add(at);
  }
  return { from, to };
}
export const rowOf = (subject) => / \(([^()]+)\)$/.exec(subject)?.[1] ?? 'no row';

/** Has it done on GitHub, and prints what it says there */
async function there() {
  const gh = (...args) => { const { status, stdout, stderr } = spawnSync('gh', args, { cwd: resolve(import.meta.dirname, '..'), encoding: 'utf8', maxBuffer: 1 << 28 }); if (status !== 0) throw new Error(stderr.trim()); return stdout.trim(); }, only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '';
  const id = gh('workflow', 'run', 'whose-red.yml', '-f', `only=${only}`).split('/').at(-1); if (!/^\d+$/.test(id)) throw new Error('gh does not say which run it has started: gh 2.87 or newer does');
  let job; do { await new Promise((done) => { setTimeout(done, 15_000); }); [job] = JSON.parse(gh('api', `repos/{owner}/{repo}/actions/runs/${id}/jobs`)).jobs; } while (job?.status !== 'completed');
  const lines = gh('api', '--allow-escape-sequences', `repos/{owner}/{repo}/actions/jobs/${job.id}/logs`).split('\n').map((l) => l.replace(/^\S+Z /, '')), from = lines.findIndex((l) => /^(GREEN|RED) {2}the newest/.test(l)), to = lines.findIndex((l, i) => i > from && l.startsWith('##['));
  console.log(from < 0 ? `It did not come to an answer: ${job.html_url}` : lines.slice(from, to < 0 ? undefined : to).join('\n').trim()); process.exitCode = job.conclusion === 'success' ? 0 : 1;
}

async function main() {
  const { fetch: fetches, git, root, writeOut } = await import('./ship/repo.mjs'), args = process.argv.slice(2), only = args.includes('--only') ? args[args.indexOf('--only') + 1] : '';
  const kept = join(root, '.vite/red'), book = (name) => { const file = join(kept, `${name}.json`), all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}; return { all, keep() { mkdirSync(kept, { recursive: true }); writeFileSync(file, JSON.stringify(all)); } }; }, runs = book('runs'), tried = book('tried');
  const ask = (path, text = false) => { const { status, stdout, stderr } = spawnSync('gh', ['api', ...(text ? ['--allow-escape-sequences'] : []), `repos/{owner}/{repo}/${path}`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }); if (status !== 0) throw new Error(`GitHub does not answer: ${stderr.trim()}`); return text ? stdout : JSON.parse(stdout); };
  const said = (commit) => { const [sha, when, subject] = git(['log', '-1', '--format=%h%x09%ad%x09%s', '--date=format:%d %b %H:%M', commit]).trim().split('\t'); return `${sha}  row ${rowOf(subject)}  ${subject.replace(/ \([^()]+\)$/, '')} (${when})`; };

  /** what was red in a run */
  const reds = (run) => {
    if (!runs.all[run.id]) {
      const { jobs } = ask(`actions/runs/${run.id}/jobs?per_page=50`), all = jobs.filter((j) => j.conclusion === 'failure'), of = all.filter((j) => j.name.startsWith('tests')).map((j) => redsOf(ask(`actions/jobs/${j.id}/logs`, true)));
      runs.all[run.id] = { tests: of.flatMap((o) => o.tests), types: [...new Set(of.flatMap((o) => o.types))], air: all.some((j) => j.name === 'air'), /** nobody knows what these found */ cut: jobs.some((j) => !['success', 'failure'].includes(j.conclusion)) }; runs.keep();
    }
    return runs.all[run.id];
  };
  const done = []; for (let page = 1; done.length < BACK && page < 9; page++) done.push(...ask(`actions/workflows/tests.yml/runs?branch=main&status=completed&per_page=100&page=${page}`).workflow_runs.filter((r) => ['success', 'failure'].includes(r.conclusion)));
  const [newest, ...older] = done; if (!newest) { console.log('No finished run of the tests.'); return; }
  const now = reds(newest), files = [...new Set(now.tests.map((t) => t.file))].filter((f) => f.includes(only)); console.log(`${newest.conclusion === 'success' ? 'GREEN' : 'RED'}  the newest finished run, on ${newest.head_sha.slice(0, 8)}: ${newest.html_url}`);
  const tip = fetches(); for (const line of now.types) { const file = line.split('(')[0]; console.log(`\n${line}\n  the last commit to it: ${said(git(['log', '-1', '--format=%H', newest.head_sha, '--', file]).trim())}`); }
  if (now.air) console.log('\nSomething hangs in the air: its marks are on that page, under "air".');

  const cases = files.map((file) => {
    const mine = now.tests.filter((t) => t.file === file), names = mine.map((t) => t.name), last = older.slice(0, BACK), n = last.findIndex((r) => { const was = reds(r); return !was.cut && !was.tests.some((t) => t.file === file && (!t.name || names.includes('') || names.includes(t.name))); }), good = last[n], red = last[n - 1] ?? newest; /* (the first run that had it red) */
    return { file, names, says: mine[0].says, good: good?.head_sha ?? null, red: red.head_sha, commits: good ? git(['rev-list', '--reverse', '--first-parent', `${good.head_sha}..${red.head_sha}`]).trim().split('\n') : [] };
  });
  const head = (c) => `\n${c.file}\n  ${c.names.length > 1 ? `${c.names.length} tests, such as: ` : ''}${c.names[0] || 'the whole file does not start'}\n  ${c.says.slice(0, 200)}`;
  if (args.includes('--list')) { for (const c of cases) console.log(`${head(c)}\n  ${c.good ? `one of the ${c.commits.length} commits after ${c.good.slice(0, 8)}, up to ${c.red.slice(0, 8)}` : `red in all of the last ${older.slice(0, BACK).length + 1} runs`}`); return; }

  /** tries these cases on that commit, all in one turn, and says how each is: red, green, or null */
  const key = (c, commit) => `${commit} ${c.file} ${c.names.join('|')}`;
  const tries = (all, commit) => {
    const open = all.filter((c) => !(key(c, commit) in tried.all)), folder = join(kept, 'tree'), out = join(kept, 'out.json');
    if (open.length) {
      writeOut(commit, folder); if (!existsSync(join(folder, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(folder, 'node_modules')); rmSync(out, { force: true });
      const here = open.filter((c) => existsSync(join(folder, c.file))), names = here.flatMap((c) => c.names), which = names.includes('') ? [] : ['-t', `^(?:${[...new Set(names)].map((n) => n.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|')})$`];
      const line = process.env.CI ? [] : ['python3', join(root, 'tools/ship/room.py'), 'run', '--gb', '2', '--kind', 'types', '--what', `whose commit made ${here.length} test files red, on ${commit.slice(0, 8)}, under 3 min`, '--'], [first, ...words] = [...line, 'perl', '-e', `alarm ${LONG}; exec @ARGV`, process.execPath, join(folder, 'node_modules/vitest/vitest.mjs'), 'run', ...here.map((c) => c.file), ...which, '--reporter=json', `--outputFile=${out}`]; if (here.length) spawnSync(first, words, { cwd: folder, stdio: ['ignore', 'ignore', 'inherit'] });
      const found = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')).testResults : null;
      for (const c of open) {
        if (!here.includes(c)) { tried.all[key(c, commit)] = 'green'; continue; } /* (the test is newer than that commit) */ const mine = found?.find((r) => r.name.endsWith(c.file)); if (!mine) continue;
        const bad = mine.assertionResults.filter((a) => a.status === 'failed'), failed = bad.map((a) => a.fullName.trim()); /* (named, and not run) */ if (mine.assertionResults.some((a) => a.status === 'skipped' && c.names.some((n) => n && plain(n) === a.fullName.trim()))) continue; if (!SLOW.test(c.says) && (bad.length ? bad.every((a) => SLOW.test(a.failureMessages.join())) : SLOW.test(mine.message))) continue; tried.all[key(c, commit)] = c.names.some((n) => (n ? failed.includes(plain(n)) : mine.status === 'failed')) || (mine.status === 'failed' && !mine.assertionResults.length) ? 'red' : 'green';
      }
      tried.keep();
    }
    return (c) => tried.all[key(c, commit)] ?? null;
  };
  /** the answer, and on GitHub a mark that ship.mjs shows to whoever ships next */ const says = (c, answer) => { console.log(`${head(c)}\n  ${answer}`); if (process.env.CI) console.log(`::error title=Red test::${`${head(c).trim()}\n  ${answer}`.replaceAll('%', '%25').replaceAll('\r', '').replaceAll('\n', '%0A')}`); };
  let mend = now.types.length; const at = cases.length ? tries(cases, tip) : null, still = cases.filter((c) => at(c) !== 'green'), fine = cases.filter((c) => at(c) === 'green');
  if (fine.length) { const then = tries(fine, newest.head_sha); for (const c of fine) console.log(`${head(c)}\n  ${then(c) === 'red' ? 'MENDED since then: green on main as it is now.' : `NOT RED HERE, on ${newest.head_sha.slice(0, 8)} neither: only on the server, or not each time.${c.good ? ` The server had it green on ${c.good.slice(0, 8)}.` : ''}`}`); }
  for (const c of still) {
    mend++; if (at(c) === null) { says(c, `CAN'T SAY: it is too slow here to tell.${c.good ? ` It is one of the ${c.commits.length} commits after ${c.good.slice(0, 8)}, up to ${c.red.slice(0, 8)}.` : ''}`); continue; }
    if (!c.good) { says(c, `RED IN ALL of the last ${older.slice(0, BACK).length + 1} runs. The last commit to the test: ${said(git(['log', '-1', '--format=%H', tip, '--', c.file]).trim())}`); continue; }
    // (all that are still open go along, so the next one finds its answers there)
    const { from, to } = await firstRed(c.commits, (i) => tries(still.filter((x) => x.commits.includes(c.commits[i])), c.commits[i])(c)), before = from < 0 ? c.good : c.commits[from], sure = tries([c], before)(c) === 'green' && tries([c], c.commits[to])(c) === 'red';
    says(c, `${!sure ? `NOT SURE: here it is not green before and red after, as on the server. By the server it is after ${before.slice(0, 8)}, at the latest` : to - from > 1 ? `ONE OF ${to - from}, the last of them` : 'SINCE'} ${said(c.commits[to])}`);
  }
  if (!cases.length && !mend) console.log('No test is red.'); process.exitCode = mend ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await (process.argv.includes('--there') ? there() : main());
