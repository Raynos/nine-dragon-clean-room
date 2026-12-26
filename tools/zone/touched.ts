// Which districts a change touches, by the names of its files: their own folders, their bodies and their unseen edges, and their rows in the two lists of railings and gaps. For the search for gaps between
// railings (tests/zone/rails-hold.test.ts), which takes too long to ask all of them each time.
//
//   node tools/zone/touched.ts [<from> [<to>]]      their names with commas between them; without a name, what lies here and is not on main yet
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../..');
export const districtsOf = (files: readonly string[]): string[] => [...new Set(files.flatMap((f) => { const m = /^src\/districts\/([^/]+)\//.exec(f) ?? /^src\/zone\/city\/(?:bodies|edges)\/[^/]+\/([^/.]+)(?:\.json|\/)/.exec(f); return m ? [m[1]!] : []; }))].sort();
/** whose rows a diff of those lists adds, changes or takes out (each row stands on a line of its own and begins with its district) */
export const rowsOf = (diff: readonly string[]): string[] => [...new Set(diff.flatMap((l) => { const m = /^[+-]\{"of":"([^"]+)"/.exec(l); return m ? [m[1]!] : []; }))].sort();
const LISTS = ['src/zone/city/side-rails', 'tests/zone/meant-gaps.json'];
const names = (...args: string[]): string[] | null => { try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).split('\n').filter(Boolean); } catch { return null; } };
const between = (...which: string[]): string[] | null => { const files = names('diff', '--name-only', ...which); return files && [...districtsOf(files), ...rowsOf(names('diff', '-U0', ...which, '--', ...LISTS) ?? [])]; };
/** (a copy without a main of its own has only what is not committed) */
export function touched(from?: string, to = 'HEAD'): string[] {
  if (from) { const l = between(from, to); if (!l) throw new Error(`git knows no way from ${from} to ${to}`); return [...new Set(l)].sort(); }
  return [...new Set([...between('HEAD') ?? [], ...districtsOf(names('ls-files', '--others', '--exclude-standard', 'src') ?? []), ...between('origin/main...HEAD') ?? []])].sort();
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) console.log(touched(process.argv[2], process.argv[3]).join(','));
