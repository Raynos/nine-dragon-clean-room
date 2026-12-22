// A run that somebody waits for, inside a slot of the line (slots.mjs). It is ended, with everything it started, when it
// takes too long, when it has said nothing for minutes, or when whoever began it is gone and nobody can hear the result.
import { spawn } from 'node:child_process';
import { fstatSync } from 'node:fs';

/** Ends with its starter, so that a slot that comes free is really free. */
const LEASH = 'data:text/javascript,const up=process.ppid;setInterval(()=>{if(process.ppid!==up)process.exit(1)},2000).unref()';
const toFile = () => { try { return fstatSync(1).isFile(); } catch { return false; } };
/** Many are begun in the background on purpose and have no parent from the start; so it is asked a little later who that is. */
let parent = null;
setTimeout(() => { parent = process.ppid; }, 3000).unref();

/** Runs a script of node's. Gives its exit code; 124 when it was ended here. `why`: what to do about it. */
export function watched(script, args, { cwd, minutes, silent = Number(process.env.SILENT_MINUTES ?? 5), why = '' }) {
  const child = spawn(process.execPath, ['--import', LEASH, script, ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'], detached: true, env: process.stdout.isTTY ? { ...process.env, FORCE_COLOR: '1' } : process.env });
  let heard = Date.now(), ended = false;
  const from = heard, end = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone already */ } };
  const stop = (what) => { if (ended) return; ended = true; console.error(what); end(); };
  for (const [stream, out] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) stream.on('data', (some) => { heard = Date.now(); out.write(some); });
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'].map((name) => [name, () => { end(); process.exit(130); }]);
  for (const [name, on] of signals) process.on(name, on);
  const timer = setInterval(() => {
    if (Date.now() - from > minutes * 60_000) stop(`Ended after ${minutes} minutes. ${why}`);
    else if (Date.now() - heard > silent * 60_000) stop(`Ended: it had said nothing for ${silent} minutes. Name one long file at a time, or find out where it hangs.`);
    else if (parent > 1 && process.ppid !== parent && !toFile()) stop('Ended: whoever started it is gone.');
  }, 500);
  return new Promise((done) => child.on('close', (code) => {
    clearInterval(timer);
    for (const [name, on] of signals) process.off(name, on);
    done(ended ? 124 : code ?? 124);
  }));
}
