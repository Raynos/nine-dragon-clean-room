// The timing lock, for one command.
//
//   node tools/timing.mjs -- node tools/bench/run.mjs      a timing: waits until no build, test or
//                                                          capture is running, and keeps new ones out
//   node tools/timing.mjs --busy -- npx vitest run x       a heavy job: waits for a timing to end
//
// tools/try.mjs and tools/green.mjs already take their place in this queue. tools/ship.mjs does not:
// a commit never waits for a timing, so a few seconds of type checking may fall inside one.
import { spawn } from 'node:child_process';
import { alone, quiet } from './ship/quiet.mjs';

const args = process.argv.slice(2), split = args.indexOf('--');
const [command, ...rest] = split < 0 ? [] : args.slice(split + 1);
if (!command) { console.error('usage: node tools/timing.mjs [--busy] -- <command>'); process.exit(2); }
const run = () => new Promise((done) => spawn(command, rest, { stdio: 'inherit' })
  .on('error', (error) => { console.error(error.message); done(127); }).on('close', (code) => done(code ?? 1)));
process.exitCode = await (args.slice(0, split).includes('--busy') ? quiet(run) : alone(run));
