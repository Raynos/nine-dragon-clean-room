// What is red on main, for whoever ships next: the marks of the newest air check on GitHub
// (tools/air-changed.mjs), and each red test with its commit (tools/whose-red.mjs, which whose-red.yml starts after every red run). Commits carry a row and not a helper's name, so the row says whose it is.
// It never stops or slows a ship by more than a few seconds: no answer means nothing is said.
import { spawnSync } from 'node:child_process';

const ask = (path, by) => {
  const { status, stdout } = spawnSync('gh', ['api', `repos/{owner}/{repo}/${path}`], { encoding: 'utf8', timeout: Math.max(1, by - Date.now()) });
  if (status !== 0) throw new Error('no answer');
  return JSON.parse(stdout);
};

/** the red tests, unless a run has been green since */
function sayTests(say, by) {
  try {
    // (one run of each kind, all three at once: most runs are left out, for the tests that began them had been too, and a long list takes GitHub 4 s)
    const last = (flow, status) => `gh api 'repos/{owner}/{repo}/actions/workflows/${flow}.yml/runs?branch=main&status=${status}&per_page=1' --jq '.workflow_runs[0] | "${flow} ${status} \\(.updated_at) \\(.id)"' &`;
    const said = spawnSync('sh', ['-c', `${last('whose-red', 'failure')} ${last('whose-red', 'success')} ${last('tests', 'success')} wait`], { encoding: 'utf8', timeout: Math.max(1, by - Date.now()) }).stdout.split('\n').map((l) => l.split(' '));
    const red = said.find(([, status]) => status === 'failure'), found = { id: red?.[3], at: red?.[2] }; if (said.length < 4 || !/^\d+$/.test(found.id) || said.some(([, status, at]) => status === 'success' && at !== 'null' && at > found.at)) return;
    const job = ask(`actions/runs/${found.id}/jobs`, by).jobs.find(({ name }) => name === 'find'); if (!job) return;
    for (const { title, message } of ask(`check-runs/${job.id}/annotations`, by).filter(({ title }) => title === 'Red test')) say(`RED on main. ${title}: ${message}\nIf that commit is yours, mend it before anything else.`);
  } catch { /* GitHub did not answer in time */ }
}

export function sayRed(say) {
  try {
    if (!/github\.com/.test(spawnSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' }).stdout)) return;
    sayTests(say, Date.now() + 12_000); const by = Date.now() + 6000;
    for (const run of ask('actions/workflows/tests.yml/runs?branch=main&per_page=5', by).workflow_runs) {
      const air = ask(`actions/runs/${run.id}/jobs`, by).jobs.find((job) => job.name === 'air');
      if (!['success', 'failure'].includes(air?.conclusion)) continue;
      if (air.conclusion === 'success') return;
      const marks = ask(`check-runs/${air.id}/annotations`, by).filter(({ title }) => title?.startsWith('Hangs in the air'));
      for (const { title, message } of marks) say(`RED on main since ${run.head_sha.slice(0, 8)} or before. ${title}\n${message.replace(/^/gm, '  ')}\nIf one of these commits is yours, mend it before anything else.`);
      return;
    }
  } catch { /* GitHub did not answer in time */ }
}
