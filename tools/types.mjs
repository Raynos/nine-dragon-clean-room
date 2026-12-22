// One type check of the whole working tree for everybody; each reads only what it says about their own files.
//
//   node tools/types.mjs src/hero/a.ts tests/hero      your files or folders: 0 when there is no fault in them, 1 when there is
//   node tools/types.mjs                               everything it said
//
// When a check has begun since your files last changed, and is under five minutes old, its answer is there at once. Otherwise a new
// one runs (2 to 5 seconds: it remembers the last one), one at a time, and answers all who ask meanwhile. It sees the tree as it is, with everybody's unfinished
// work in it. In a copy of the repository it reads that copy. To know whether your files alone fit main, as for a commit: node tools/try.mjs <your files>, which does not wait either.
import { execFile, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { promisify } from 'node:util';
import { typesOnly } from './ship/quiet.mjs';

const ROOT = resolve(import.meta.dirname, '..'), FRESH = 5 * 60_000;

/** the faults, each with the lines that belong to it, as [file, text] */
export function faults(out) {
  const all = [];
  for (const line of out.split('\n')) {
    const at = line.match(/^(\S[^(]*)\(\d+,\d+\): error /);
    if (at) all.push([at[1], line]); else if (/^\s+\S/.test(line) && all.length) all.at(-1)[1] += `\n${line}`;
  }
  return all;
}

/** those in my files or folders, and the names of the others' files with faults */
export function mine(all, files) {
  const own = (file) => !files.length || files.some((f) => file === f || file.startsWith(`${f.replace(/\/$/, '')}/`));
  return { own: all.filter(([file]) => own(file)).map(([, text]) => text), others: [...new Set(all.filter(([file]) => !own(file)).map(([file]) => file))] };
}

const changed = (path) => { try { const is = statSync(path); return is.isDirectory() ? Math.max(is.mtimeMs, ...readdirSync(path).map((n) => changed(join(path, n)))) : is.mtimeMs; } catch { return 0; } };

async function main() {
  const files = process.argv.slice(2).map((f) => relative(ROOT, resolve(f))), kept = join((await promisify(execFile)('getconf', ['DARWIN_USER_TEMP_DIR'])).stdout.trim(), `nine-dragon-types${/* a copy of the repository has answers of its own */ ROOT.replace(/[^\w]+/g, '-')}.json`);
  let is = null;
  const newest = Math.max(0, ...(files.length ? files : ['src', 'pages', 'tests']).map((f) => changed(join(ROOT, f))));
  const good = () => { try { is = JSON.parse(readFileSync(kept, 'utf8')); } catch { is = null; } return is && is.began >= newest && Date.now() - is.began < FRESH; };
  if (good()) console.log(`(a check of ${Math.round((Date.now() - is.began) / 1000)} s ago, after the last change of these files)`);
  // (one at a time and beside the line for memory: who waited for the lock may find that the one before it answered already)
  else await typesOnly(async () => {
    if (good()) return; const began = Date.now(), run = spawnSync(process.execPath, [join(ROOT, 'node_modules/typescript/bin/tsc'), '--noEmit', '--incremental', '--tsBuildInfoFile', join(ROOT, '.vite/types-here.tsbuildinfo')], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
    is = { began, code: run.status, out: run.stdout + run.stderr }; if (is.code !== 0 && !faults(is.out).length) { console.error(is.out.trim() || 'The check ended without an answer.'); process.exit(2); }
    writeFileSync(`${kept}.${process.pid}`, JSON.stringify(is)); renameSync(`${kept}.${process.pid}`, kept);
  }, console.log, 'types for everybody', undefined, 'types-all');
  const { own, others } = mine(faults(is.out), files);
  console.log(own.length ? own.join('\n') : files.length ? 'No fault in your files.' : 'No fault.');
  if (others.length) console.log(`Faults in ${others.length} other file${others.length > 1 ? 's' : ''}, perhaps because of yours: ${others.slice(0, 12).join(', ')}`);
  process.exit(own.length ? 1 : 0);
}

if (import.meta.main) await main();
