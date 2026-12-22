// Proof that the old game, Dead Drop, is still the one that was public on 21 December 2026.
//
//   node tools/dead-drop.ts <built site>    says which parts differ from the fingerprints below
//
// The fingerprints were taken from the files GitHub was serving that day, before next/ was added.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export const PARTS: Record<string, string> = {
  play: '12d3519cd07532781a35e2067b05ffe7c73ac7fd67a2a94bdfb12ce0ecc8d0e1',
  look: '64acc2ef9d6fce343f043760cee058558fc92c171bee6effafa148d4cc461ebe',
  field: '15243d55dcffa3e2ea262aa3f14eab17cd90dde2a719dc07778cc5d1f4b2a21a',
  '.': 'bdda2234814388f9527b3f39ba6e3abea9247ff23b1287349e8f1980ca5e9a94',
};

/** The guide prints the commit it was built from. That line may change, and nothing else. */
const STAMP = /Build [0-9a-f]{7,40}, [^<]*/;

/** One hash over every name and every byte in a part. '.' is the files beside the folders. */
export function fingerprint(site: string, part: string) {
  const top = join(site, part);
  const files = readdirSync(top, { withFileTypes: true, recursive: part !== '.' })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .map((path): [string, string] => [relative(site, path).replaceAll('\\', '/'), path])
    .sort(([a], [b]) => (a < b ? -1 : 1));
  const all = createHash('sha256');
  for (const [name, path] of files) {
    const bytes = readFileSync(path);
    const same = name === 'index.html' ? bytes.toString('utf8').replace(STAMP, 'Build') : bytes;
    all.update(`${name}\n${createHash('sha256').update(same).digest('hex')}\n`);
  }
  return all.digest('hex');
}

/** The parts that are not what was public. An empty list means the old game is untouched. */
export const changedParts = (site: string, parts = PARTS) =>
  Object.keys(parts).filter((part) => fingerprint(site, part) !== parts[part]);

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  if (!process.argv[2]) throw new Error('usage: node tools/dead-drop.ts <built site>');
  const changed = changedParts(resolve(process.argv[2]));
  console.log(changed.length ? `Changed: ${changed.join(', ')}` : 'Dead Drop is unchanged');
  process.exitCode = changed.length ? 1 : 0;
}
