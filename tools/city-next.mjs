// Put the newest whole city on the public page pages/city, if it is no worse than the one that is there.
//
//   node tools/city-next.mjs <join folder> --try      says what it would do, and changes nothing
//   node tools/city-next.mjs <join folder>            makes the public file, puts it among the release's files, and changes
//                                                     pages/city/now.json. Then ship that one file, and the page has the new city
//
// The folder is one of the join's (docs/research/v2-for-real/big/tools/join), with a state.json. It is refused when its storm has not
// been passed, when fewer ways or places are open than in the city on the page, when he does not stand at a place of the page's list,
// and when a word of the plan or a piece of a file from Epic's person is left in what would go public.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { lighter, pack } from './city-page.mjs';
import { madeFromEpic } from './ship/epic.mjs';

const ROOT = resolve(import.meta.dirname, '..'), NOW = join(ROOT, 'pages/city/now.json'), read = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** Why this city may not replace the one on the page: an empty list, or it may. `now`: pages/city/now.json; `state`: the join's state.json */
export function worse(now, state) {
  const why = [];
  if (state.storm?.passed !== true) why.push(state.storm?.passed === false ? 'it failed its storm' : 'its storm has not been run to the end');
  for (const [name, path] of Object.entries({ pieces: state.files?.pieces, coloured: state.files?.coloured })) if (!path) why.push(`its ${name} file is missing`);
  for (const what of ['ways', 'places']) {
    const [open, all] = state[what] ?? [], old = now[what]; if (!(open >= 0)) { why.push(`it does not say how many ${what} are open`); continue; }
    // (the list itself may grow: then only as many as before are asked for)
    if (old && open < old[0]) why.push(`${open} of ${all} ${what} are open, and on the page ${old[0]} of ${old[1]}`);
  }
  return why;
}

if (process.argv[1] === import.meta.filename) {
  const args = process.argv.slice(2), only = args.includes('--try'), folder = args.find((a) => !a.startsWith('--')); if (!folder) { console.error('usage: node tools/city-next.mjs <join folder> [--try]'); process.exit(2); }
  const state = read(join(folder, 'state.json')), now = read(NOW);
  if (state.version === now.city) { console.log(`City ${now.city} is on the page already.`); process.exit(0); }
  const why = worse(now, state); if (why.length) { console.log(`City ${state.version} stays off the page: ${why.join('; ')}.`); process.exit(1); }
  const made = pack(state.files.pieces, state.files.coloured, { coloured: true, light: await lighter() }); if (made.id !== state.version) throw new Error(`state.json is of ${state.version}, its files of ${made.id}`);
  const known = read(join(ROOT, 'tools/ship/epic-prints.json')), epic = madeFromEpic(made.bytes, { files: new Set(known.files), pieces: new Set(known.pieces) }); if (epic) throw new Error(epic);
  const { runnerImport } = await import('vite'), { module } = await runnerImport(join(ROOT, 'tools/city-stands.ts'), { configFile: false, root: ROOT, logLevel: 'error' });
  const off = await module.fallsFrom(made.city, made.drawn, read(join(ROOT, 'pages/city/places.json'))); if (off.length) { console.log(`City ${state.version} stays off the page. He does not stand at:\n  ${off.join('\n  ')}`); process.exit(1); }
  console.log(`City ${state.version}: ${(made.bytes.length / 1e6).toFixed(1)} MB, ways ${state.ways.join(' of ')}, places ${state.places.join(' of ')}, and he stands at every place of the list.`);
  if (only) process.exit(0);
  const work = mkdtempSync(join(tmpdir(), 'city-next-'));
  try { writeFileSync(join(work, made.name), made.bytes); execFileSync('gh', ['release', 'upload', 'films', join(work, made.name)], { cwd: ROOT, stdio: 'inherit' }); } finally { rmSync(work, { recursive: true, force: true }); }
  writeFileSync(NOW, `${JSON.stringify({ ...made.now, ways: state.ways, places: state.places }, null, 2)}\n`);
  console.log('Now ship pages/city/now.json.'); process.exit(0);
}
