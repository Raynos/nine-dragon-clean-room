// Plays a walk on one of GitHub's machines (walk.yml, tools/walk.mjs) and prints what it says. Nothing runs here, so it needs no place in the line.
//   node tools/walk-there.mjs                                   which walks there are
//   node tools/walk-there.mjs kite-roofs                        tools/walks/kite-roofs.mjs, in the newest game on main
//   node tools/walk-there.mjs kite-roofs 4c1d8c84 gang,net      in the game of that commit; only these parts, and the first one, which opens the page
//   ... --public plays the public game itself, whatever is out just now: nothing is built, and `commit` counts for nothing
//   ... --real   lets the page's time run as it likes, --webgpu has all shaders made, which is slow: both only to compare
// Walk and commit have to be on GitHub: the walk is the newest one on main. At most eight run at once; whoever comes later waits here, and who has waited longest goes first.
// (GitHub gives us 20 machines: publishing needs up to 7 at a time, the tests and test pages 7, drawings 3)
// It ends with 0 if all held. Keep the log: it is on GitHub too, under the address it prints, for everybody to read.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const MOST = 8, flags = process.argv.slice(2).filter((x) => x.startsWith('--')), [walk, commit = 'main', parts = ''] = process.argv.slice(2).filter((x) => !x.startsWith('--')), rest = (s) => new Promise((done) => { setTimeout(done, s * 1000); });
if (!walk) { console.log(`usage: node tools/walk-there.mjs <walk> [commit] [part,part]\nwalks here: ${readdirSync(join(import.meta.dirname, 'walks')).map((f) => f.replace(/\.mjs$/, '')).join(', ')}`); process.exit(2); }
const gh = (...args) => { const { status, stdout, stderr } = spawnSync('gh', args, { cwd: resolve(import.meta.dirname, '..'), encoding: 'utf8', maxBuffer: 1 << 28 }); if (status !== 0) throw new Error(stderr.trim() || `gh ${args[0]} did not work`); return stdout.trim(); };
/** GitHub may not answer once: that ends no walk. Nor does it that all of us together have asked too often: that is over within the hour */
const asks = async (...args) => { for (let i = 0, full = 0; ; i++) try { return gh(...args); } catch (e) { if (/rate limit/i.test(e.message) && full++ < 40) { if (full === 1) console.log('GitHub takes no more questions this hour: this one waits.'); i--; await rest(90 + 20 * Math.random()); continue; } if (i >= 4 || /HTTP 4(04|22)/.test(e.message)) throw e; await rest(15); } };
const no = (why) => { console.error(why); process.exit(2); };

/* (the limit is no answer: it was taken for a walk that isn't there) */ let sha = ''; try { sha = await asks('api', `repos/{owner}/{repo}/commits/${commit}`, '--jq', '.sha'); } catch { no(`GitHub does not know the commit ${commit}: is it pushed?`); }
try { await asks('api', `repos/{owner}/{repo}/contents/tools/walks/${walk}.mjs`, '--jq', '.sha'); } catch { no(`There is no tools/walks/${walk}.mjs on main at GitHub: push it first.`); }
const others = async () => JSON.parse(await asks('api', 'repos/{owner}/{repo}/actions/workflows/walk.yml/runs?per_page=30', '--jq', '[.workflow_runs[] | select(.status != "completed")] | length'));
/** Who waits on this Mac: a file each, named by the time he came and his process. Without it whoever asked at the right second went first, and some waited as long as others kept coming */
/** The missions' whole walks go before all others, in the order they open in: whoever waits for his turn is named by the mission's number instead of the time */
const FIRST = { 'one-hand': 1, 'the-rent': 2, 'the-door': 3, 'the-show': 4, 'nine-oclock': 5, 'one-more-cut': 6, 'six-hundred-and-eleven': 7, 'the-burying': 8, goodnight: 9, 'the-gate': 10, 'the-count': 11, 'the-first-station': 12, 'nobody-believes-a-screen': 13, 'left-arm': 14, supper: 15, 'their-windows': 16, 'the-cut': 17, quiet: 18, 'the-last-day': 19, 'both-hands': 20 };
const LINE = join(import.meta.dirname, '../.vite/walks'), mine = `${/* (in pieces too: the pieces of a mission play side by side) */ FIRST[walk] ?? Date.now()}-${process.pid}`; mkdirSync(LINE, { recursive: true }); writeFileSync(join(LINE, mine), `${walk} ${parts}`);
const leaves = () => rmSync(join(LINE, mine), { force: true }); process.on('exit', leaves); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));
const lives = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } }, before = () => readdirSync(LINE).filter((f) => { if (lives(Number(f.split('-')[1]))) return true; rmSync(join(LINE, f), { force: true }); return false; }).sort((a, b) => parseInt(a) - parseInt(b)).indexOf(mine);
for (let said = -1; ;) { const k = before(); if (await others() + k < MOST) break; if (said !== k) { console.log(`${MOST} walks are out: this one waits, ${k ? `${k} before it` : 'the next to go'}.`); said = k; } await rest(20 + 5 * Math.random()); }

const url = gh('workflow', 'run', 'walk.yml', '-f', `walk=${walk}`, '-f', `commit=${sha}`, '-f', `parts=${parts}`, '-f', `real=${flags.includes('--real') ? 1 : ''}`, '-f', `webgpu=${flags.includes('--webgpu') ? 1 : ''}`, '-f', `public=${flags.includes('--public') ? 1 : ''}`), id = url.split('/').at(-1); if (!/^\d+$/.test(id)) no('gh does not say which run it has started: gh 2.87 or newer does');
console.log(`${walk} on ${flags.includes('--public') ? 'the public game' : sha.slice(0, 8)}: ${url}`); await rest(8); /* (GitHub's list knows it by now) */ leaves(); await rest(37);
let job; do { await rest(20); [job] = JSON.parse(await asks('api', `repos/{owner}/{repo}/actions/runs/${id}/jobs`)).jobs; } while (job?.status !== 'completed');
const lines = (await asks('api', '--allow-escape-sequences', `repos/{owner}/{repo}/actions/jobs/${job.id}/logs`)).split('\n').map((l) => l.replace(/^\S+Z /, '')), from = lines.findIndex((l) => /^WALK /.test(l)), to = lines.findIndex((l, i) => i > from && /^(ALL RIGHT|NOT RIGHT)/.test(l));
if (from < 0) console.log(`It did not come to the walk (${job.conclusion}):\n${lines.filter((l) => /##\[error\]|rror/.test(l)).slice(0, 12).join('\n')}`);
else console.log(lines.slice(from, to < 0 ? undefined : to + 1).filter((l) => !l.startsWith('##[error]')).join('\n').trim());
process.exitCode = job.conclusion === 'success' ? 0 : 1;
