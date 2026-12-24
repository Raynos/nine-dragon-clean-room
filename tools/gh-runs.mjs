// The one place that asks GitHub how our runs stand. Some 17 walks and drawings waited at once, each asked for its own run every 20 s, and GitHub answered nobody any more ("API rate limit
// exceeded", 23 December 2026, 23:36). Now the answer lies in a file for everybody on this Mac, one process renews it, and the others read it.
//   node tools/gh-runs.mjs          what runs or waits just now
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..'), AT = process.env.GH_RUNS_AT ?? join(ROOT, '.vite/gh'), LIST = join(AT, 'runs.json'), SHUT = join(AT, 'shut.json'), LOCK = join(AT, 'lock');
/** s: so old the list may be; so long nobody asks after a limit, at least; and after any other failure; so long an asker may take before he counts as gone; and so often a run is asked for alone */
const FRESH = 20, LIMIT = 60, FAILED = 15, GONE = 45, ALONE = 120;
const rest = (s) => new Promise((done) => { setTimeout(done, s * 1000); }), read = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } };
/** whole or not at all: nobody reads half a file */
const write = (file, what) => { mkdirSync(AT, { recursive: true }); const wet = `${file}.${process.pid}`; writeFileSync(wet, JSON.stringify(what)); renameSync(wet, file); };
const clock = (ms) => new Date(ms).toTimeString().slice(0, 8);

/** GitHub lets nobody ask until then */
export class Shut extends Error { constructor({ until, why }) { super(`GitHub is not asked before ${clock(until)}: ${why}`); this.until = until; } }
const shut = () => { const is = read(SHUT); return is && is.until > Date.now() ? is : null; };
let said = 0;
/** nobody asks while it is shut. `waits`: until it opens again, and says so once; otherwise it throws */
async function opens(waits) { for (let is; (is = shut());) { if (!waits) throw new Shut(is); if (said !== is.until) { said = is.until; console.log(new Shut(is).message); } await rest(Math.min(30, (is.until - Date.now()) / 1000 + Math.random())); } }

const gh = (args) => new Promise((done) => { execFile('gh', args, { cwd: ROOT, maxBuffer: 1 << 28, timeout: (GONE - 10) * 1000 }, (e, out, err) => done({ ok: !e, out: String(out), err: String(err).trim() || (e ? e.message.split('\n')[0] : '') })); });
/** was it a limit? Then it is shut for all, as long as the answer says and a minute at least */
function limits({ out, err }, head = {}) {
  if (!/rate limit|abuse detection|HTTP 429/i.test(`${err} ${out.slice(0, 4000)}`) && head.status !== 429) return false;
  const after = Number(head['retry-after']) || 0, back = head['x-ratelimit-remaining'] === '0' ? Number(head['x-ratelimit-reset']) * 1000 - Date.now() : 0, until = Date.now() + Math.max(LIMIT * 1000, after * 1000, back);
  if ((shut()?.until ?? 0) < until) write(SHUT, { until, why: 'too many questions' }); return true;
}
/** Any other question, asked once. After a limit it waits with all the others; when GitHub doesn't answer it tries again. `sure`: a no is a no */
export async function asks(args, { sure = false, tries = 5 } = {}) {
  for (let i = 1; ; i++) { await opens(true); const is = await gh(args); if (is.ok) return is.out.trim(); if (limits(is)) { i--; continue; } if (i >= tries || (sure && /HTTP 4\d\d|Could not resolve/i.test(is.err))) throw new Error(is.err || `gh ${args[0]} did not work`); await rest(FAILED); }
}

const KEPT = ['id', 'name', 'display_title', 'path', 'event', 'status', 'conclusion', 'head_sha', 'run_number', 'created_at', 'updated_at', 'html_url'], less = (run) => Object.fromEntries(KEPT.map((k) => [k, run[k]]));
/** the first lines of `gh api -i`, and what comes after them */
const parts = (text) => { const cut = /\r?\n\r?\n/.exec(text), top = cut ? text.slice(0, cut.index) : text, [first, ...lines] = top.split(/\r?\n/); return { head: { status: Number(/^HTTP\S* (\d+)/.exec(first)?.[1]) || 0, ...Object.fromEntries(lines.map((l) => [l.slice(0, l.indexOf(':')).toLowerCase(), l.slice(l.indexOf(':') + 1).trim()])) }, body: cut ? text.slice(cut.index + cut[0].length) : '' }; };
async function renews(had) {
  const is = await gh(['api', '-i', ...(had?.etag ? ['-H', `If-None-Match: ${had.etag}`] : []), 'repos/{owner}/{repo}/actions/runs?per_page=100']), { head, body } = parts(is.out);
  /* (nothing is new: that answer costs nothing) */ if (head.status === 304 && had) { write(LIST, { ...had, at: Date.now() }); return; }
  if (is.ok) try { write(LIST, { at: Date.now(), etag: head.etag ?? null, runs: JSON.parse(body).workflow_runs.map(less) }); return; } catch (e) { is.err = `not to be read: ${e.message}`; }
  if (!limits(is, head)) write(SHUT, { until: Date.now() + FAILED * 1000, why: (is.err || 'no answer').slice(0, 120) });
}

const lives = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
/** one at a time. Whoever died with the lock in his hand, or takes too long, loses it */
function locks() {
  mkdirSync(AT, { recursive: true }); const mine = `${process.pid} ${Date.now()} ${Math.random()}`; try { writeFileSync(LOCK, mine, { flag: 'wx' }); return mine; } catch (e) { if (e.code !== 'EEXIST') throw e; }
  let his; try { his = readFileSync(LOCK, 'utf8'); } catch { return null; } const [pid, at] = his.split(' ').map(Number); if (!his || (lives(pid) && Date.now() - at < GONE * 1000)) return null;
  /* (moved away and looked at: it may be somebody's new one by now) */ const away = `${LOCK}.${process.pid}`; try { renameSync(LOCK, away); if (readFileSync(away, 'utf8') !== his) { try { writeFileSync(LOCK, readFileSync(away), { flag: 'wx' }); } catch { /* somebody has it */ } } rmSync(away, { force: true }); } catch { /* somebody was quicker */ } return null;
}
const unlocks = (mine) => { try { if (readFileSync(LOCK, 'utf8') === mine) rmSync(LOCK, { force: true }); } catch { /* it is gone */ } };

/** The 100 newest runs, not older than 20 s. `after`: and not from before this time (ms). `waits`: false throws `Shut` instead of waiting while GitHub lets nobody ask */
export async function runs({ after = 0, waits = true } = {}) {
  const good = (is) => !!is && Array.isArray(is.runs) && is.at > Math.max(Date.now() - FRESH * 1000, after);
  for (;;) {
    let is = read(LIST); if (good(is)) return is.runs; await opens(waits); const mine = locks(); if (!mine) { await rest(.3 + .3 * Math.random()); continue; }
    try { /* (somebody may have renewed it, or been refused, just before) */ is = read(LIST); if (!good(is) && !shut()) await renews(is); } finally { unlocks(mine); }
  }
}
/** Waits until this run has ended, and gives it. One that is not among the 100 newest is asked for alone, every two minutes at most */
export async function ended(id, { every = 20 } = {}) {
  const from = Date.now(); let alone = from - ALONE * 1000 + 60_000;
  for (;;) {
    let run = (await runs()).find((r) => String(r.id) === String(id)); if (!run && Date.now() - alone >= ALONE * 1000) { alone = Date.now(); run = less(JSON.parse(await asks(['api', `repos/{owner}/{repo}/actions/runs/${id}`]))); }
    if (run?.status === 'completed') return run; await rest(every + 5 * Math.random());
  }
}
/** its only job and what that wrote: two questions, at the end */
export async function told(id) { const [job] = JSON.parse(await asks(['api', `repos/{owner}/{repo}/actions/runs/${id}/jobs`])).jobs; if (!job) return { job: null, lines: [] }; return { job, lines: (await asks(['api', '--allow-escape-sequences', `repos/{owner}/{repo}/actions/jobs/${job.id}/logs`])).split('\n').map((l) => l.replace(/^\S+Z /, '')) }; }
/** a commit's whole number, and whether these files are on main: one question for all */
export async function known(commit, files = []) {
  const q = `query($owner: String!, $name: String!, $commit: String!${files.map((_, i) => `, $f${i}: String!`).join('')}) { repository(owner: $owner, name: $name) { commit: object(expression: $commit) { __typename oid } ${files.map((_, i) => `f${i}: object(expression: $f${i}) { oid }`).join(' ')} } }`;
  const { repository: r } = JSON.parse(await asks(['api', 'graphql', '-F', 'owner={owner}', '-F', 'name={repo}', '-f', `commit=${commit}`, ...files.flatMap((f, i) => ['-f', `f${i}=main:${f}`]), '-f', `query=${q}`], { sure: true })).data;
  return { sha: r.commit?.__typename === 'Commit' ? r.commit.oid : '', there: files.map((_, i) => !!r[`f${i}`]) };
}
export const open = (all, name) => all.filter((r) => r.status !== 'completed' && r.name.startsWith(name));

if (import.meta.main) { for (const r of (await runs()).filter((x) => x.status !== 'completed')) console.log(`${r.status.padEnd(12)} ${r.name.slice(0, 60).padEnd(60)} ${r.html_url}`); console.log(`as of ${clock(read(LIST).at)}`); }
