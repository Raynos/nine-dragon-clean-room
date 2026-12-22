// The timing lock, for one command.
//
//   node tools/timing.mjs -- node tools/bench/run.mjs      a timing: waits until no build, test or
//                                                          capture is running, and keeps new ones out
//   node tools/timing.mjs --busy -- npx vitest run x       a heavy job: waits for a timing to end
//   node tools/timing.mjs --label "draws, 90 s (B9b)" -- <command>
//                                                          what those who wait are shown. Without it
//                                                          they see the command
//
// tools/try.mjs and tools/green.mjs already take their place in this queue. tools/ship.mjs does not:
// a commit never waits for a timing, so a few seconds of type checking may fall inside one.
import { spawn } from 'node:child_process';
import { alone, quiet } from './ship/quiet.mjs';

const args = process.argv.slice(2), split = args.indexOf('--');
const [command, ...rest] = split < 0 ? [] : args.slice(split + 1);
if (!command) { console.error('usage: node tools/timing.mjs [--busy] [--label "what (row)"] -- <command>'); process.exit(2); }
const run = () => new Promise((done) => spawn(command, rest, { stdio: 'inherit' })
  .on('error', (error) => { console.error(error.message); done(127); }).on('close', (code) => done(code ?? 1)));
const mine = args.slice(0, split), at = mine.indexOf('--label');
// The command without the folders in it, which would name this machine.
const what = at >= 0 ? mine[at + 1] : [command, ...rest].map((word) => word.replace(/^(?:\/|~).*\//, '')).join(' ').slice(0, 100);
process.exitCode = await (mine.includes('--busy') ? quiet : alone)(run, console.log, what);
