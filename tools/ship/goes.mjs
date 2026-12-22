// A throwaway folder goes when the run that made it is over, however that ended: also when it was killed, where no
// `finally` runs and no signal can be caught.
import { spawn } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { alive } from './slots.mjs';

/** A small guard of its own waits until this process is gone, and then removes exactly these paths. Call it before making them. */
export function goesWithMe(...paths) {
  spawn('/bin/sh', ['-c', 'up=$1; shift; while kill -0 "$up" 2>/dev/null; do sleep 2; done; sleep 3; rm -rf -- "$@"', 'guard', String(process.pid), ...paths], { detached: true, stdio: 'ignore' }).unref();
}

/** The folders a tool names by its own process number: gives the living ones, and removes those of dead runs. Nothing else is touched. */
export function mine(folder) {
  let names = [];
  try { names = readdirSync(folder); } catch { return []; }
  const living = [];
  for (const name of names) {
    const pid = Number(name.match(/^(\d+)(?:\.index)?$/)?.[1]);
    if (!pid) continue;
    if (!alive(pid)) rmSync(join(folder, name), { recursive: true, force: true });
    else if (!name.endsWith('.index')) living.push(name);
  }
  return living;
}
