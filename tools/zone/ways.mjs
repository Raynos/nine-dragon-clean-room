// Feels the walking floors of the city's open parts (src/zone/city/bake.ts) and writes them for the game to fetch.
//
//   node tools/zone/ways.mjs <the city's file, .city.gz>      writes src/zone/city/ways/<city>.ways, packed with gzip (an eighth of its size)
//                                                             Four processes (MANY=2: two), about 10 s for each cell of 64 m
//   node tools/zone/ways.mjs <the city's file> --at x,z x,z   only the columns of cells (64 m) round these places; the rest stays as it is
//   node tools/zone/ways.mjs --from <file.ways> --at x,z x,z  takes them out of a file that is felt already
//
// Run it again for a new city, when a district has got its card or a larger box, and when a card names other pieces as `gone` or `unpainted`.
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { gunzipSync, gzipSync } from 'node:zlib';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), at = args.indexOf('--at'), from = args[0] === '--from' ? args[1] : null, [path, part, out] = at > 0 ? [args[0]] : args, { city } = JSON.parse(readFileSync(join(ROOT, 'pages/city/now.json'), 'utf8')), MANY = Number(process.env.MANY ?? 4);
if (!from && !path?.includes(city)) { console.error(`Give the file of the city that is out now, ${city}`); process.exit(1); }
const bake = (await runnerImport(join(ROOT, 'src/zone/city/bake.ts'), { configFile: false, root: ROOT, logLevel: 'error' })).module, t = performance.now();
if (at > 0) {
  const want = bake.columns(args.slice(at + 1).map((p) => { const [x, z] = p.split(',').map(Number); return { min: { x, y: 0, z }, max: { x, y: 0, z } }; })), open = bake.OPEN.filter((c) => want.some((w) => w.i === c.i && w.k === c.k)); if (!want.length || open.length !== want.length) { console.error('One of these places lies in no column that is felt'); process.exit(1); }
  const file = join(ROOT, 'src/zone/city/ways', `${city}.ways`), old = new Uint8Array(gunzipSync(readFileSync(file))), /* (what these columns had goes first: a cell without any floor today gives no tile, and its old one stayed in the file) */ b = bake.join([bake.only(old, bake.OPEN.filter((c) => !open.includes(c))), from ? bake.only(new Uint8Array(gunzipSync(readFileSync(from))), open) : await bake.feel(JSON.parse(gunzipSync(readFileSync(path)).toString()), open)]);
  writeFileSync(file, gzipSync(b.file, { level: 9 })); console.log(`${city}: ${open.length} columns anew, ${b.floors} floors, ${b.gates} gates, in ${((performance.now() - t) / 1000).toFixed(1)} s`);
} else if (part !== undefined) {
  writeFileSync(out, await bake.feel(JSON.parse(gunzipSync(readFileSync(path)).toString()), bake.OPEN.filter((_, i) => i % MANY === Number(part))));
} else {
  const temp = mkdtempSync(join(tmpdir(), 'ways-')), files = Array.from({ length: Math.min(MANY, bake.OPEN.length) }, (_, i) => join(temp, `${i}.part`));
  try {
    await Promise.all(files.map((f, i) => promisify(execFile)(process.execPath, [import.meta.filename, path, String(i), f])));
    const b = bake.join(files.map((f) => new Uint8Array(readFileSync(f)))), dir = join(ROOT, 'src/zone/city/ways'); for (const f of readdirSync(dir)) if (f.startsWith(`${city}.`)) rmSync(join(dir, f));
    const packed = gzipSync(b.file, { level: 9 }); if (packed.length > 2e6) throw new Error(`the floors are ${(packed.length / 1e6).toFixed(2)} MB packed; a file of the repo holds 2 at most`); writeFileSync(join(dir, `${city}.ways`), packed);
    console.log(`${city}: ${b.floors} floors, ${b.tiles} tiles, ${b.gates} gates, ${(packed.length / 1e6).toFixed(2)} MB packed, ${(b.file.length / 1e6).toFixed(2)} MB unpacked, in ${((performance.now() - t) / 1000).toFixed(1)} s`);
  } finally { rmSync(temp, { recursive: true }); }
}
