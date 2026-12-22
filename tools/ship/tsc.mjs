// The type checker, with what it learnt the last time: half the work, and a second when nothing changed. `kept` is one note for all folders of one
// kind (they lie equally deep, so its paths fit); it is put in and taken back whole, so that several at once never read half of it.
import { copyFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const NOTE = '.types-note';
/** what to say to tsc in that folder. Call `keep` when it is done */
export function remembers(folder, kept) {
  const note = join(folder, NOTE); try { copyFileSync(kept, note); } catch { /* the first time */ }
  return { words: ['--noEmit', '--pretty', 'false', '--incremental', '--tsBuildInfoFile', note],
    keep() { try { copyFileSync(note, `${kept}.${process.pid}`); renameSync(`${kept}.${process.pid}`, kept); } catch { /* it did not get so far */ } } };
}
