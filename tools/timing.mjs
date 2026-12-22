// The timing lock, for one command.
//
//   node tools/timing.mjs -- node tools/bench/run.mjs      a timing: waits until no build, test or
//                                                          capture is running, and keeps new ones out
//   node tools/timing.mjs --busy -- npx vitest run x       a heavy job: waits for a timing to end
//   node tools/timing.mjs --label "draws, 90 s (B9b)" -- <command>
//                                                          what those who wait are shown. Without it
//                                                          they see the command
//
//   node tools/timing.mjs --minutes 8 -- <command>
//                                                          a timing is ended after 5 minutes, or after
//                                                          so many, 10 at most: all tests wait for it
//
// tools/try.mjs and tools/green.mjs already take their place in this queue. tools/ship.mjs does not:
// a commit never waits for a timing, so a few seconds of type checking may fall inside one.
import { spawn } from 'node:child_process';
import { CHECK, PAGE, alone, quiet, typesOnly } from './ship/quiet.mjs';

const args = process.argv.slice(2), split = args.indexOf('--');
const [command, ...rest] = split < 0 ? [] : args.slice(split + 1);
if (!command) { console.error('usage: node tools/timing.mjs [--busy] [--minutes 5] [--label "what (row)"] -- <command>'); process.exit(2); }
const mine = args.slice(0, split), at = mine.indexOf('--label'), long = mine.indexOf('--minutes');
const minutes = mine.includes('--busy') ? Infinity : Math.min(10, long < 0 ? 5 : Number(mine[long + 1]));
if (!(minutes > 0)) { console.error('--minutes needs a number above 0, 10 at most.'); process.exit(2); }
let child = null;
const end = () => { try { if (child) process.kill(-child.pid, 'SIGKILL'); } catch { /* gone already */ } };
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { end(); process.exit(130); });
const run = () => new Promise((done) => {
  child = spawn(command, rest, { stdio: 'inherit', detached: true });
  const late = minutes < Infinity && setTimeout(() => {
    console.error(`Ended after ${minutes} minutes: all tests wait for a timing. Measure less at once, or give it --minutes, 10 at most.`);
    end();
  }, minutes * 60_000);
  child.on('error', (error) => { console.error(error.message); done(127); }).on('close', (code) => { clearTimeout(late); done(code ?? 1); });
});
// The command without the folders in it, which would name this machine.
const what = at >= 0 ? mine[at + 1] : [command, ...rest].map((word) => word.replace(/^(?:\/|~).*\//, '')).join(' ').slice(0, 100);
const words = [command, ...rest].join(' '), check = /\b(?:tsc|vitest)\b/.test(words), types = /(?:^|[\s/])tsc\b/.test(words) && !/vitest|&&|;|\.sh\b|\.mjs\b/.test(words);
process.exitCode = await (mine.includes('--busy') ? types ? typesOnly(run, console.log, what) : quiet(run, console.log, what, check ? CHECK : PAGE) : alone(run, console.log, what));
