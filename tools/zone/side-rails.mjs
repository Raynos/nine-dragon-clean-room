// Gives the railings of src/zone/city/side-rails/<city>.json their bodies: writes them into src/zone/city/bodies/<city>/<district>.json, in place of those it wrote there before.
//
//   node tools/zone/side-rails.mjs            and then feel the floors of their columns anew, as it says at the end (tools/zone/ways.mjs --at)
//
// Run it when the list has changed, and after BAKE=1 of tests/zone/bounds.test.ts for one of these districts, which writes that file from the beginning (tests/zone/side-rails.test.ts is red until then).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runnerImport } from 'vite';

const ROOT = resolve(import.meta.dirname, '../..'), read = (f) => JSON.parse(readFileSync(join(ROOT, f), 'utf8')), { city } = read('pages/city/now.json'), LIST = `src/zone/city/side-rails/${city}.json`, LAST = '.vite/side-rails-last.json';
const { bodiesOfRail } = (await runnerImport(join(ROOT, 'src/zone/city/side-rails.ts'), { configFile: false, root: ROOT, logLevel: 'error' })).module, textOf = (rows) => rows.map((b) => JSON.stringify(b));
// (which rows are its own: those of the list as it was committed last, and those it wrote here since. A piece that was moved left its old body standing, and nobody saw it)
let was = []; try { was = JSON.parse(execFileSync('git', ['show', `HEAD:${LIST}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch { /* it is new */ }
const list = read(LIST), last = existsSync(join(ROOT, LAST)) ? read(LAST) : { of: [], rows: [] }, old = new Set([...last.rows, ...[...was, ...list].flatMap((r) => textOf(bodiesOfRail(r)))]), spots = new Set();
for (const id of new Set([...was, ...list].map((r) => r.of).concat(last.of))) {
  const file = join(ROOT, `src/zone/city/bodies/${city}/${id}.json`), had = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [], own = list.filter((r) => r.of === id).flatMap(bodiesOfRail), rows = [...had.filter((b) => !old.has(JSON.stringify(b))), ...own];
  writeFileSync(file, `[${textOf(rows).join(',\n')}]\n`); console.log(`${id}: ${own.length} bodies of railings, ${rows.length} in all`);
}
mkdirSync(join(ROOT, '.vite'), { recursive: true }); writeFileSync(join(ROOT, LAST), JSON.stringify({ of: [...new Set(list.map((r) => r.of))], rows: list.flatMap((r) => textOf(bodiesOfRail(r))) }));
for (const { line } of list) for (const [x, , z] of line) spots.add(`${Math.floor((x + 256) / 64) * 64 - 256 + 32},${Math.floor((z + 256) / 64) * 64 - 256 + 32}`);
console.log(`node tools/zone/ways.mjs <the city's file> --at ${[...spots].join(' ')}`);
