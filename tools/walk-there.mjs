// Plays a walk on one of GitHub's machines (walk.yml, tools/walk.mjs) and prints what it says. Nothing runs here, so it needs no place in the line.
//   node tools/walk-there.mjs                                   which walks there are
//   node tools/walk-there.mjs kite-roofs                        tools/walks/kite-roofs.mjs, in the newest game on main
//   node tools/walk-there.mjs kite-roofs 4c1d8c84 gang,net      in the game of that commit; only these parts, and the first one, which opens the page
//   ... --real   lets the page's time run as it likes, --webgpu has all shaders made, which is slow: both only to compare
// Walk and commit have to be on GitHub: the walk is the newest one on main. At most four run at once; one more waits here for its turn.
// (GitHub gives us 20 machines: publishing needs up to 7 at a time, the tests and test pages 7, drawings 3)
// It ends with 0 if all held. Keep the log: it is on GitHub too, under the address it prints, for everybody to read.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const MOST = 4, flags = process.argv.slice(2).filter((x) => x.startsWith('--')), [walk, commit = 'main', parts = ''] = process.argv.slice(2).filter((x) => !x.startsWith('--')), rest = (s) => new Promise((done) => { setTimeout(done, s * 1000); });
if (!walk) { console.log(`usage: node tools/walk-there.mjs <walk> [commit] [part,part]\nwalks here: ${readdirSync(join(import.meta.dirname, 'walks')).map((f) => f.replace(/\.mjs$/, '')).join(', ')}`); process.exit(2); }
const gh = (...args) => { const { status, stdout, stderr } = spawnSync('gh', args, { cwd: resolve(import.meta.dirname, '..'), encoding: 'utf8', maxBuffer: 1 << 28 }); if (status !== 0) throw new Error(stderr.trim() || `gh ${args[0]} did not work`); return stdout.trim(); };
/** GitHub may not answer once: that ends no walk */ const asks = async (...args) => { for (let i = 0; ; i++) try { return gh(...args); } catch (e) { if (i === 4) throw e; await rest(15); } };
const no = (why) => { console.error(why); process.exit(2); };

let sha = ''; try { sha = gh('api', `repos/{owner}/{repo}/commits/${commit}`, '--jq', '.sha'); } catch { no(`GitHub does not know the commit ${commit}: is it pushed?`); }
try { gh('api', `repos/{owner}/{repo}/contents/tools/walks/${walk}.mjs`, '--jq', '.sha'); } catch { no(`There is no tools/walks/${walk}.mjs on main at GitHub: push it first.`); }
const others = async () => JSON.parse(await asks('api', 'repos/{owner}/{repo}/actions/workflows/walk.yml/runs?per_page=30', '--jq', '[.workflow_runs[] | select(.status != "completed")] | length'));
/** the side stories that have to be done first: until 9 in the morning (New York) on 23 December 2026 they get five places, and all others three */
const FIRST = ['one-bed-two-men', 'the-odds', 'the-odds-away', 'the-long-hour', 'half-a-house', 'four-families'], most = () => (Date.now() > Date.parse('2026-12-23T14:00:00Z') ? MOST : FIRST.includes(walk) ? 5 : 3);
for (let said = false; await others() >= most(); said = true) { if (!said) console.log(`${most()} walks are out already: this one waits for its turn.`); await rest(30 + 15 * Math.random()); }

const url = gh('workflow', 'run', 'walk.yml', '-f', `walk=${walk}`, '-f', `commit=${sha}`, '-f', `parts=${parts}`, '-f', `real=${flags.includes('--real') ? 1 : ''}`, '-f', `webgpu=${flags.includes('--webgpu') ? 1 : ''}`), id = url.split('/').at(-1); if (!/^\d+$/.test(id)) no('gh does not say which run it has started: gh 2.87 or newer does');
console.log(`${walk} on ${sha.slice(0, 8)}: ${url}`); await rest(45);
let job; do { await rest(20); [job] = JSON.parse(await asks('api', `repos/{owner}/{repo}/actions/runs/${id}/jobs`)).jobs; } while (job?.status !== 'completed');
const lines = (await asks('api', '--allow-escape-sequences', `repos/{owner}/{repo}/actions/jobs/${job.id}/logs`)).split('\n').map((l) => l.replace(/^\S+Z /, '')), from = lines.findIndex((l) => /^WALK /.test(l)), to = lines.findIndex((l, i) => i > from && /^(ALL RIGHT|NOT RIGHT)/.test(l));
if (from < 0) console.log(`It did not come to the walk (${job.conclusion}):\n${lines.filter((l) => /##\[error\]|rror/.test(l)).slice(0, 12).join('\n')}`);
else console.log(lines.slice(from, to < 0 ? undefined : to + 1).filter((l) => !l.startsWith('##[error]')).join('\n').trim());
process.exitCode = job.conclusion === 'success' ? 0 : 1;
