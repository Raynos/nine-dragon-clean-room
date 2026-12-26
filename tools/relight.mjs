// The city's light worked out anew, for the city that is there: after its lamps changed (tools/city-light.ts, src/zone/city/stair-lamps.ts). Nothing else in the file changes.
//
//   node tools/relight.mjs [--out <folder>]       reads the file pages/city/now.json names from .vite/films, writes the new one there and into now.json
//
// The new file has to go to the release `films` before what names it is pushed.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { lighter } from './city-page.mjs';

const root = resolve(import.meta.dirname, '..'), at = process.argv.indexOf('--out'), out = at < 0 ? join(root, '.vite/films') : resolve(process.argv[at + 1]), page = join(root, 'pages/city/now.json');
const now = JSON.parse(readFileSync(page, 'utf8')), was = JSON.parse(gunzipSync(readFileSync(join(root, '.vite/films', now.file.split('/').pop()))).toString()), t = performance.now();
const light = (await lighter())(was.city, was.drawn, was.palette), bytes = gzipSync(JSON.stringify({ ...was, light }), { level: 9 }), name = `${now.city}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.city.gz`;
mkdirSync(out, { recursive: true }); writeFileSync(join(out, name), bytes); writeFileSync(page, `${JSON.stringify({ ...now, file: now.file.replace(/[^/]+$/, name), bytes: bytes.length }, null, 2)}\n`);
console.log(`${name}: ${(bytes.length / 1e6).toFixed(2)} MB (it was ${(now.bytes / 1e6).toFixed(2)}), ${was.light?.lamps} lamps before, ${light.lamps} now, ${((performance.now() - t) / 1000).toFixed(0)} s`);
