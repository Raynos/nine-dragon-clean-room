// Epic's person: learn the private files' prints, or look for them.
//
//   node tools/epic.mjs --learn ../nine-dragon-private/epic ../nine-dragon-private/free-head
//        writes tools/ship/epic-prints.json from the first folder, leaving out what the second also
//        has. Run it again whenever a new private file is made
//   node tools/epic.mjs --look [commit ...]     looks through every file of these commits (HEAD)
//   node tools/epic.mjs --look-in <folder>      looks through a folder, such as a built site
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { madeFromEpic, prints, whole } from './ship/epic.mjs';

const LIST = join(import.meta.dirname, 'ship/epic-prints.json');
const inside = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
const [what, ...rest] = process.argv.slice(2);
const report = (found, count) => { console.log([...found, `${count} files looked at, ${found.length} made from Epic's person.`].join('\n')); if (found.length) process.exitCode = 1; };
const known = () => { const { files, pieces } = JSON.parse(readFileSync(LIST, 'utf8')); return { files: new Set(files), pieces: new Set(pieces) }; };
const WORDS = /\.(?:md|m?[jt]s|py|txt|html|css|ya?ml|c|sh)$/;

if (what === '--learn' && rest.length) {
  const [epic, ...free] = rest, files = new Set(), pieces = new Set();
  for (const path of inside(epic)) { const bytes = readFileSync(path); files.add(whole(bytes)); for (const print of prints(bytes)) pieces.add(print); }
  for (const path of free.flatMap(inside)) { const bytes = readFileSync(path); files.delete(whole(bytes)); for (const print of prints(bytes)) pieces.delete(print); }
  writeFileSync(LIST, `${JSON.stringify({ files: [...files].sort(), pieces: [...pieces].sort() })}\n`);
  console.log(`${files.size} files and ${pieces.size} pieces learnt.`);
} else if (what === '--look-in' && rest.length === 1) {
  const list = known(), paths = inside(rest[0]).filter((path) => !WORDS.test(path));
  report(paths.flatMap((path) => { const why = madeFromEpic(readFileSync(path), list); return why ? [`${path}: ${why}`] : []; }), paths.length);
} else if (what === '--look') {
  const list = known(), seen = new Map();
  for (const commit of rest.length ? rest : ['HEAD']) {
    for (const line of execFileSync('git', ['ls-tree', '-r', '-z', commit], { encoding: 'utf8', maxBuffer: 1 << 29 }).split('\0')) {
      const match = line.match(/^\d+ blob ([0-9a-f]+)\t([^]*)$/);
      if (match && !WORDS.test(match[2])) seen.set(match[1], match[2]);
    }
  }
  const found = [], all = [...seen.keys()];
  for (let i = 0; i < all.length; i += 200) {
    const out = spawnSync('git', ['cat-file', '--batch'], { input: all.slice(i, i + 200).join('\n') + '\n', maxBuffer: 2 ** 31 - 1, timeout: 120_000 }).stdout;
    for (let at = 0; at < out.length;) {
      const end = out.indexOf(10, at), [sha, , size] = out.toString('latin1', at, end).split(' ');
      const why = madeFromEpic(out.subarray(end + 1, end + 1 + Number(size)), list);
      if (why) found.push(`${seen.get(sha)}: ${why}`);
      at = end + 2 + Number(size);
    }
  }
  report(found, all.length);
} else { console.error('usage: node tools/epic.mjs --learn <private folder> [free folder] | --look [commit ...] | --look-in <folder>'); process.exitCode = 2; }
