// Has anything that came to main since a commit was checked to do with that commit's files? Then its types are checked once more, under the lock. If not, both sides
// were right by themselves and touch each other nowhere. What this can't see is a third file that needs both; the tests of main see that (red.mjs says it to everybody).
import { posix } from 'node:path';

const CODE = /\.(?:ts|tsx|mts|mjs)$/, BARE = /(?:\.d)?\.(?:ts|tsx|mts|mjs|js|json)$/;
/** a file that all code hangs on, whoever imports it */
const ALL = /(?:^|\/)(?:tsconfig[^/]*|package)\.json$|\.d\.ts$|^vite[^/]*\.ts$/;

/** what a file imports by a path, as paths of the repository without their endings. `globs`: it takes whole folders in */
export function importsOf(path, text) {
  const near = [...text.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"](\.[^'"]+)['"]/g)].map((m) => posix.join(posix.dirname(path), m[1].split('?')[0]).replace(BARE, ''));
  return { near: new Set(near), globs: /import\.meta\.glob/.test(text) };
}
const named = (path) => { const bare = path.replace(BARE, ''); return [bare, bare.replace(/\/index$/, '')]; };

/** `mine` and `theirs`: Map(path -> its text, or null when it is gone) */
export function touch(mine, theirs) {
  if ([...mine.keys(), ...theirs.keys()].some((path) => ALL.test(path))) return true;
  const one = ([path, text], others) => {
    if (others.has(path)) return true; if (text === null || !CODE.test(path)) return false; const { near, globs } = importsOf(path, text);
    // (a loader of whole folders asks something of each file in them, and which folders is not worked out here)
    return (globs && [...others.keys()].some((other) => CODE.test(other))) || [...others.keys()].some((other) => named(other).some((name) => near.has(name)));
  };
  return [...mine].some((file) => one(file, theirs)) || [...theirs].some((file) => one(file, mine));
}

/** Both as `changes` gives them. */
export function related(mine, came, readBlobs) {
  const code = (all) => all.filter(({ path }) => CODE.test(path) || /\.json$/.test(path)), ours = code(mine), theirs = code(came); if (!ours.length || !theirs.length) return false;
  const blobs = readBlobs([...ours, ...theirs].filter(({ path, to }) => to && CODE.test(path)).map(({ to }) => to.sha)), texts = (all) => new Map(all.map(({ path, to }) => [path, to ? blobs.get(to.sha)?.toString('utf8') ?? '' : null]));
  return touch(texts(ours), texts(theirs));
}
