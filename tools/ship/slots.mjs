// A line for heavy jobs on this Mac: so many at once, first come first served. It is one line for the
// whole machine, whatever folder a job runs in, so its files are in the system's temporary folder.
// The system drops a slot when its holder dies.
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const rest = (ms) => new Promise((done) => setTimeout(done, ms));
export const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
const ago = (from) => { const s = Math.round((Date.now() - from) / 1000); return s < 90 ? `${s} s` : `${Math.round(s / 60)} min`; };

/** The jobs of one kind, 'wait' or 'run', the oldest first. */
function jobs(folder, kind) {
  return readdirSync(folder).filter((name) => name.startsWith(`${kind}-`)).sort().flatMap((name) => {
    const [, since, pid] = name.split('-').map(Number);
    if (!alive(pid)) { rmSync(join(folder, name), { force: true }); return []; }
    try { return [{ since, pid, what: readFileSync(join(folder, name), 'utf8') }]; } catch { return []; }
  });
}

/** Do the work in one of `count` slots, when its turn comes. */
export async function inLine(name, count, what, work, say = console.log) {
  const folder = join(process.env.SLOTS_DIR ?? join(tmpdir(), 'nine-dragon-slots'), name);
  mkdirSync(folder, { recursive: true });
  const came = Date.now();
  let mine = join(folder, `wait-${came}-${process.pid}`), said = came - 12_000, slot = null;
  const leave = () => rmSync(mine, { force: true });
  process.on('exit', leave);
  writeFileSync(mine, what);
  try {
    while (!slot) {
      const ahead = jobs(folder, 'wait').findIndex(({ pid }) => pid === process.pid);
      for (let i = 1; ahead <= 0 && i <= count && !slot; i++) {
        const lock = new DatabaseSync(join(folder, `slot-${i}.lock`), { timeout: 0 });
        try { lock.exec('BEGIN EXCLUSIVE'); slot = lock; } catch (error) {
          lock.close();
          if (!/locked|busy/i.test(error.message)) throw error;
        }
      }
      if (slot) break;
      if (Date.now() - said > 15_000) {
        said = Date.now();
        say(`Waiting ${ago(came)} for one of ${count} slots, ${Math.max(ahead, 0)} ahead of you. Running: ${jobs(folder, 'run').map((job) => `${job.what} (${ago(job.since)})`).join('; ')}`);
      }
      await rest(250);
    }
    const now = join(folder, `run-${Date.now()}-${process.pid}`);
    renameSync(mine, now);
    mine = now;
    return await work();
  } finally {
    leave();
    process.off('exit', leave);
    if (slot) { slot.exec('ROLLBACK'); slot.close(); }
  }
}
