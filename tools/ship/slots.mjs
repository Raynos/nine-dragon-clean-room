// A line for heavy jobs on this Mac: so many at once, first come first served. It is one line for the
// whole machine, whatever folder a job runs in, so its files are in the system's temporary folder.
// The system drops a slot when its holder dies.
import { appendFileSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const rest = (ms) => new Promise((done) => setTimeout(done, ms));
export const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
const ago = (from) => { const s = Math.round((Date.now() - from) / 1000); return s < 90 ? `${s} s` : `${Math.round(s / 60)} min`; };

/** The jobs of one kind, 'wait' or 'run', the oldest first. */
function jobs(folder, kind) {
  return readdirSync(folder).filter((name) => name.startsWith(`${kind}-`)).sort().flatMap((name) => {
    const [, since, pid] = name.split('-').map(Number), short = name.endsWith('-short');
    if (!alive(pid)) { rmSync(join(folder, name), { force: true }); return []; }
    try { return [{ since, pid, short, what: readFileSync(join(folder, name), 'utf8') }]; } catch { return []; }
  });
}

/** The line for tests: four slots for all, and a fifth for short runs. Its second name: until 22 December a run took its slot
 * before its place in memory. One of that kind and one of today's would wait for each other in the same slots. */
export const TESTS = 5, TEST_LINE = 'tests-2';

/** How long the last run of this name took, in any of the lines for tests (s); null when it never ran. */
export function tookLast(what, lines = [TEST_LINE, 'quick']) {
  const all = lines.flatMap((name) => { try { return readFileSync(join(process.env.SLOTS_DIR ?? join(tmpdir(), 'nine-dragon-slots'), name, 'ended'), 'utf8').trim().split('\n').map((line) => JSON.parse(line)); } catch { return []; } });
  return all.filter((run) => run.what === what.slice(0, 80)).sort((a, b) => (a.at < b.at ? -1 : 1)).at(-1)?.ran ?? null;
}

/** How long the last ten took, in the middle (s); null when nothing has ended yet. */
function lately(folder) {
  let took = [];
  try { took = readFileSync(join(folder, 'ended'), 'utf8').trim().split('\n').slice(-10).map((line) => JSON.parse(line).ran).sort((a, b) => a - b); } catch { /* none yet */ }
  return took.length ? took[took.length >> 1] : null;
}

/**
 * Do the work in one of `count` slots, when its turn comes. The last slot is for short jobs alone, and they have a
 * line of their own to it; a short job takes any other slot too, when it is first in the whole line. The work is told
 * whether it has the short slot: then it must end within a few minutes.
 */
export async function inLine(name, count, what, work, { say = console.log, short = false } = {}) {
  const folder = join(process.env.SLOTS_DIR ?? join(tmpdir(), 'nine-dragon-slots'), name);
  mkdirSync(folder, { recursive: true });
  const came = Date.now();
  let mine = join(folder, `wait-${came}-${process.pid}${short ? '-short' : ''}`), said = came - 12_000, slot = null, quick = false;
  const leave = () => rmSync(mine, { force: true });
  process.on('exit', leave);
  writeFileSync(mine, what);
  try {
    while (!slot) {
      const line = jobs(folder, 'wait'), place = (some) => some.findIndex(({ pid }) => pid === process.pid);
      const ahead = place(line), before = place(line.filter((job) => job.short));
      const mayTake = [...(short && before <= 0 ? [count] : []), ...(ahead <= 0 ? Array.from({ length: count - 1 }, (_, i) => i + 1) : [])];
      for (const i of mayTake) {
        if (slot) break;
        const lock = new DatabaseSync(join(folder, `slot-${i}.lock`), { timeout: 0 });
        try { lock.exec('BEGIN EXCLUSIVE'); slot = lock; quick = i === count; } catch (error) {
          lock.close();
          if (!/locked|busy/i.test(error.message)) throw error;
        }
      }
      if (slot) break;
      if (Date.now() - said > 15_000) {
        said = Date.now();
        const took = lately(folder);
        say(`Waiting ${ago(came)} for ${short ? `the short slot, ${Math.max(before, 0)} ahead of you, or ` : ''}one of ${count - 1} slots, ${Math.max(ahead, 0)} ahead of you. Running: ${jobs(folder, 'run').map((job) => `${job.what} (${ago(job.since)})`).join('; ')}${took === null ? '' : `. The last ten took ${took < 90 ? `${took} s` : `${Math.round(took / 60)} min`} in the middle`}`);
      }
      await rest(250);
    }
    const now = join(folder, `run-${Date.now()}-${process.pid}`);
    renameSync(mine, now);
    mine = now;
    const began = Date.now();
    try { return await work(quick); } finally {
      // (one short line: two that end at once do not mix)
      appendFileSync(join(folder, 'ended'), `${JSON.stringify({ at: new Date().toISOString(), waited: Math.round((began - came) / 1000), ran: Math.round((Date.now() - began) / 1000), short: quick, what: what.slice(0, 80) })}\n`);
    }
  } finally {
    leave();
    process.off('exit', leave);
    if (slot) { slot.exec('ROLLBACK'); slot.close(); }
  }
}
