// node tools/v3/camera/ledger.mjs survey/views.json new-ledger.json run-dir ...
// Preserve failed attempts as well as retries. A clean ray is never an
// assertion that the promised view has been independently reviewed.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, inspect } from './readback.mjs';

const [file, destination, ...folders] = process.argv.slice(2);
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const registered = json(file), layouts = ['desktop', 'portrait', 'landscape'];
const rows = registered.map(({ key, save, name, p, from, to, down }) =>
  ({ key, save, name, p, from, to, down, attempts: Object.fromEntries(layouts.map(k => [k, []])) }));
const runs = [], unaccounted = [];
for (const folder of folders) {
  const { route, layout, tier, trials, events, build, failure, errors, console: messages } = json(join(folder, 'report.json'));
  const run = basename(folder);
  if (runs.some(r => r.run === run)) throw new Error('Repeated run name ' + run);
  runs.push({ run, layout, tier, build, failure, errors, messages });
  if (!trials?.length) continue;
  const trace = json(join(folder, 'trace.json'));
  for (const { id, began, ended, failure } of trials) {
    const { expected, start } = route.steps.find(s => s.trial?.id === id).trial;
    const row = rows.find(v => v.save === expected.save);
    if (!row) { unaccounted.push({ run, id, reason: 'unknown seat' }); continue; }
    const attempted = trace.filter(t => t.ms >= began && t.ms <= ended);
    const lens = inspect(attempted, row), follow = describe(attempted.filter(t => !t.film));
    const issues = [...lens.problems];
    if (failure) issues.push(failure);
    if (errors.length) issues.push('exception');
    if (messages?.length) issues.push('console error');
    if (tier.phone !== (layout !== 'desktop') || tier.coarse !== tier.phone || tier.renderer !== tier.phone || !tier.gpu)
      issues.push('input or render tier');
    const event = label => events.find(e => e.name === id + '-' + label);
    const seat = event('seat'), returned = event('return'), out = event('exit');
    if (seat?.pin.name !== row.name || !returned || !out) issues.push('incomplete');
    const shots = ['approach', 'in', 'start', 'middle', 'last', 'back', 'left', 'right', 'exit'];
    const missing = shots.filter(s => !existsSync(join(folder, id + '-' + s + '.jpg')));
    if (missing.length) issues.push('missing ' + missing.join(' '));
    if (event('back') && event('left') && event('right')) {
      const rotated = side => {
        const d = event(side).yaw - event('back').yaw;
        return Math.atan2(Math.sin(d), Math.cos(d));
      };
      if (rotated('left') < .6 || rotated('right') > -.6) issues.push('incomplete turn');
    }
    if (follow.inside || follow.blockedAfterCut || follow.shoulderContacts || follow.pulls.length || follow.hidden)
      issues.push('follow');
    row.attempts[layout].push({ run, id, start, issues, lens, follow, failure,
      gained: returned?.gained, wasKnown: seat?.pin.done });
  }
}
for (const layout of layouts) {
  const last = rows.map(v => v.attempts[layout].at(-1));
  console.log(layout, rows.length, 'registered,', last.filter(Boolean).length, 'attempted,',
    last.filter(a => a && !a.failure).length, 'finished,', last.filter(a => a?.issues.length).length, 'flagged');
  for (const row of rows) if (!row.attempts[layout].length) unaccounted.push({ key: row.key, layout, reason: 'untested' });
}
writeFileSync(destination, JSON.stringify({ rows, runs, unaccounted }, null, 2) + '\n', { flag: 'wx' });
if (unaccounted.length || rows.some(v => layouts.some(layout => v.attempts[layout].at(-1)?.issues.length))) process.exitCode = 1;
