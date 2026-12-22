// What is red on main, for whoever ships next: the marks of the newest air check on GitHub
// (tools/air-changed.mjs). Commits carry a row and not a helper's name, so the row says whose it is.
// It never stops or slows a ship by more than a few seconds: no answer means nothing is said.
import { spawnSync } from 'node:child_process';

const ask = (path, by) => {
  const { status, stdout } = spawnSync('gh', ['api', `repos/{owner}/{repo}/${path}`], { encoding: 'utf8', timeout: Math.max(1, by - Date.now()) });
  if (status !== 0) throw new Error('no answer');
  return JSON.parse(stdout);
};

export function sayRed(say) {
  try {
    const by = Date.now() + 6000;
    if (!/github\.com/.test(spawnSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' }).stdout)) return;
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
