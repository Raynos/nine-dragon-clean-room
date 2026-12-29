// A reproducible audit of a pinned game. Generated files belong in a fresh scratch directory.
// python3 tools/ship/room.py run --gb 7 --kind strength -- nice -n 15 node --max-old-space-size=6000 tools/survey/v3.mjs baseline <out>
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { baseline } from './v3/baseline.mjs';
import { json, root } from './v3/input.mjs';

const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const git = (...args) => {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32e6 });
  if (result.status !== 0) throw new Error(result.stderr || result.error);
  return result.stdout.trim();
};

const paths = ['src', 'pages', 'districts', 'story', 'pnpm-lock.yaml', 'package.json', 'tsconfig.json'];
export function provenance(source, commit) {
  const { file, city, bytes } = source.cityFile();
  const dir = join(source.root, '.vite/films'), local = join(dir, basename(file));
  if (!existsSync(local)) throw new Error('Get the current city with node tools/films.mjs .vite/films --city');
  if (readdirSync(dir).find((f) => f.startsWith(city + '-') && f.endsWith('.city.gz')) !== basename(file))
    throw new Error('Multiple city releases with this ID. Use an isolated film directory for ' + basename(file));
  if (readFileSync(local).length !== bytes) throw new Error('Incomplete city file');
  const tools = join(source.root, 'tools/survey');
  const inputs = {
    tree: git('ls-tree', commit, '--', ...paths),
    survey: readdirSync(tools, { recursive: true }).filter((p) => p.endsWith('.mjs')).sort().map((p) => [p, hash(join(tools, p))]),
    film: hash(local), file: basename(file), city,
    ways: hash(join(source.root, 'src/zone/city/ways', city + '.ways')),
    fronts: hash(join(source.root, 'src/zone/city/fronts', city + '.fronts')),
  };
  return { commit, ...inputs, signature: createHash('sha256').update(JSON.stringify(inputs)).digest('hex') };
}

/** A fixed export, never a worktree. Only the measuring tools come from the current folder.
 * A change of the same game source between jobs therefore cannot hide a changed view. */
export async function pinned(out, revision, run) {
  const commit = git('rev-parse', '--verify', '--end-of-options', revision + '^{commit}');
  const dir = mkdtempSync(join(out, 'source-'));
  try {
    const transfer = spawnSync('bash', ['-o', 'pipefail', '-c',
      'git archive "$1" -- "${@:3}" | tar -xf - -C "$2"', 'export', commit, dir, ...paths], { cwd: root, encoding: 'utf8' });
    if (transfer.status !== 0) throw new Error(transfer.stderr || transfer.error);
    cpSync(join(root, 'tools/survey'), join(dir, 'tools/survey'), { recursive: true });
    symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
    mkdirSync(join(dir, '.vite'));
    symlinkSync(join(root, '.vite/films'), join(dir, '.vite/films'), 'dir');
    const source = await import(pathToFileURL(join(dir, 'tools/survey/v3/input.mjs')).href);
    const start = provenance(source, commit);
    console.log('Game', start.commit, 'survey', start.signature);
    await run(source, start);
    const end = provenance(source, commit), stable = start.signature === end.signature;
    writeFileSync(join(out, 'build.json'), JSON.stringify({ start, stable, ...(!stable && { end }) }, null, 1));
    if (!stable) throw new Error('The survey changed during the run. Diagnostic use only.');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function census(out, city, root) {
  const dir = join(out, 'base'), fronts = join(out, 'fronts.bin');
  writeFileSync(fronts, gunzipSync(readFileSync(join(root, 'src/zone/city/fronts', city + '.fronts'))));
  const run = spawnSync(process.execPath, ['--max-old-space-size=6000', 'tools/survey/survey.mjs', dir,
    '--sorter', 'src/page/kinds.ts', '--fronts', 'src/fronts/plain.ts', fronts], { cwd: root, stdio: 'inherit' });
  if (run.status !== 0) throw new Error('The base survey failed. Inspect its output before continuing.');
}

async function main([verb, folder, sourcePath, tier, ...args]) {
  if (verb === 'gaps') {
    if (!folder || !sourcePath || tier) throw new Error('Use gaps <map-data.js or cameras.json> <empty scratch folder>');
    const { gapKit } = await import('./v3/contact.mjs');
    console.log(JSON.stringify(gapKit(folder, sourcePath)));
    return;
  }
  if (verb === 'kit') {
    const { kit } = await import('./v3/contact.mjs');
    console.log(JSON.stringify(kit(folder, sourcePath, tier, ...args)));
    return;
  }
  if (['cell', 'view', 'floor', 'face', 'sample', 'mission', 'check'].includes(verb)) {
    const { query } = await import('./v3/query.mjs');
    if (tier || args.length) throw new Error('Unexpected extra arguments');
    console.log(JSON.stringify(query(verb, folder, sourcePath), null, 2));
    return;
  }
  const volume = verb === 'volume';
  if (!folder || args.length || (volume ? (!sourcePath || !['desktop', 'touch'].includes(tier ?? 'desktop')) : verb !== 'baseline' || tier))
    throw new Error('Use node tools/survey/v3.mjs baseline <empty output folder> [game revision] or volume <empty output folder> <baseline folder> [desktop|touch]');
  const out = resolve(folder);
  if (out === root || out.startsWith(root + '/')) throw new Error('Keep generated data outside the checkout');
  mkdirSync(out, { recursive: true });
  if (readdirSync(out).length) throw new Error('Use an empty scratch folder to keep earlier evidence');
  const revision = volume ? json(join(sourcePath, 'build.json')).start.commit : sourcePath ?? 'HEAD';
  await pinned(out, revision, async (source, start) => {
    if (volume) {
      const { scan } = await import(pathToFileURL(join(source.root, 'tools/survey/v3/scan.mjs')).href);
      await source.withCity(out, (city) => scan(out, resolve(sourcePath), city, start, tier === 'touch'));
      return;
    }
    census(out, start.city, source.root);
    await source.withCity(out, async (city) => {
      const { report } = await baseline(out, city);
      console.log('Cells', report.total, 'with owners', report.assignments, 'including', report.walk.components, 'walking levels');
      console.log('Static finds and views', report.finds, report.views, 'manual approaches', report.manual.length);
      console.log('Boundary changes', report.boundaries, 'outside the old ground boxes', report.offGround);
    });
  });
}

if (import.meta.main) await main(process.argv.slice(2));
