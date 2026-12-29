// Ask before every new row. Brings in the owner's newest word, reads the row's State and Needs in the
// plan, then says yes (exit 0) or no (exit 1).
//
//   node tools/may-start.mjs Z8                  yes only if everything Z8 needs is Done
//   node tools/may-start.mjs Z8 --lead-says-go   landed work counts too. Only when the lead or your brief says so
import { ownerWord, sayOwner } from './ship/owner.mjs';
import { BEFORE, PLAN, REMAKE, mayStart, rows } from './ship/plan.mjs';
import { Refused, fileAt, git, takeIn, withLock } from './ship/repo.mjs';

try {
  const flags = process.argv.slice(2).filter((arg) => arg.startsWith('-')), [id, ...more] = process.argv.slice(2).filter((arg) => !arg.startsWith('-'));
  if (!id || more.length || flags.some((flag) => flag !== '--lead-says-go')) throw new Refused('usage: node tools/may-start.mjs <row> [--lead-says-go]');
  const commit = await withLock('ship', takeIn);
  const word = ownerWord(commit);
  sayOwner(word, console.log);
  const remake = fileAt(commit, REMAKE) ?? '';
  const current = rows(remake).has(id) ? REMAKE : PLAN;
  const since = git(['log', '--diff-filter=A', '--format=%h', commit, '--', current]).trim().split('\n').pop();
  const { yes, says } = mayStart(id, fileAt(commit, current) ?? '', git(['log', '--format=%h %s', commit]), flags.length > 0, { plan: fileAt(commit, BEFORE) ?? '', since });
  for (const line of says) console.log(line);
  const go = yes && word === 'go';
  console.log(go ? `GO. ${id} may start.` : `NO. ${id} may not start.`);
  if (!go) process.exitCode = 1;
} catch (error) {
  if (!(error instanceof Refused)) throw error;
  console.error(`${error.message}\nStart nothing new.`);
  process.exitCode = 1;
}
