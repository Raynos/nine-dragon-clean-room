// Feel the walking routes of a test ground once, and write them as a file the page only has to read.
//
//   node tools/ways.mjs levels slopes      writes pages/walk/ways/<ground>.ways
//
// Run it again when a ground has changed: tests/ways checks that each file still fits its ground.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '..'), OUT = join(ROOT, 'pages/walk/ways'), wanted = process.argv.slice(2);
if (!wanted.length) { console.error('Name one ground or more, by the file it is in and its id: levels, slopes, blocks'); process.exit(1); }
const load = async (file) => (await runnerImport(join(ROOT, file), { configFile: false, root: ROOT, logLevel: 'error' })).module;
const { bakeGroundWays } = await load('src/ways/bake-ground.ts');
const files = { levels: 'levels', close: 'levels', slopes: 'slopes', blocks: 'blocks', houses: 'rooms' };
mkdirSync(OUT, { recursive: true });
for (const id of wanted) {
  const ground = files[id] && (await load(`src/page/grounds/${files[id]}.ts`)).grounds.find((g) => g.id === id);
  if (!ground) { console.error(`No ground called ${id}`); process.exit(1); }
  const t = performance.now(), b = await bakeGroundWays(ground);
  if (b.file.length > 2e6) { console.error(`${id}: ${(b.file.length / 1e6).toFixed(1)} MB is over the 2 MB a file in the repo may have. Not written`); continue; }
  writeFileSync(join(OUT, `${id}.ways`), b.file);
  console.log(`${id}: ${b.floors} floors, ${b.tiles} tiles, ${b.gates} gates, ${(b.file.length / 1e6).toFixed(2)} MB in ${((performance.now() - t) / 1000).toFixed(1)} s`);
}
