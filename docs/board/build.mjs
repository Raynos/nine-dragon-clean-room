// Builds the one progress page: data.mjs goes into page.html, and the District mockups are copied beside it.
//   node docs/board/build.mjs <folder to publish from>
// Other pictures (p/, n/, m/) are put in that folder by hand; the build stops if the page names one that is missing.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as data from './data.mjs';

const to = process.argv[2];
if (!to) throw new Error('usage: node docs/board/build.mjs <folder to publish from>');
const mock = join(import.meta.dirname, '../mockups/slice');
mkdirSync(join(to, 'c'), { recursive: true });

const districts = data.districts.map((d) => {
  const shots = d.shots.flatMap(([k, name, text]) => {
    const src = join(mock, d.id, `${k}.jpg`), out = `c/slice-${d.id}-${k}.jpg`;
    if (!existsSync(src)) return [];
    copyFileSync(src, join(to, out));
    return [[k, name, text, out]];
  });
  return { ...d, shots, at: [shots.length >= 10 ? 2 : shots.length ? 1 : 0, ...d.at] };
});
const all = { ...data, districts };
const json = JSON.stringify(all).replaceAll('<', '\\u003c');
const named = [...new Set([...json.matchAll(/"([pnmc]\/[\w.-]+\.(?:jpg|mp4))"/g)].map((m) => m[1]).concat(data.pairs.flatMap(([f]) => [`${f}-grey.jpg`, `${f}-paint.jpg`])))];
const gone = named.filter((f) => !existsSync(join(to, f)));
if (gone.length) throw new Error(`missing pictures:\n${gone.join('\n')}`);
writeFileSync(join(to, 'index.html'), readFileSync(join(import.meta.dirname, 'page.html'), 'utf8').replace('/*DATA*/{}', () => json));
console.log(named.length, 'files named;', districts.map((d) => `${d.id} ${d.shots.length}`).join(', '));
