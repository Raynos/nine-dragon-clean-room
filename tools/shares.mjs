// What each share of the city still lacks. Ends with 1 when one claims a step that is not whole, or a quest has a
// mistake in it.
//
//   node tools/shares.mjs              every share in districts/, in short
//   node tools/shares.mjs red-door     everything one of them lacks
//   node tools/shares.mjs --in <folder>    a folder that holds districts/ and story/, such as a test's
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { faults } from '../src/zone/faults.ts';
import { clashes, finished, missing, refused, STEPS } from '../src/zone/share.ts';

const HOME = join(import.meta.dirname, '..');
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const files = (folder, end) => (existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith(end)).sort().map((name) => join(folder, name)) : []);

/** The rooms somebody drew, whose sheets pass. Until src/plan/rooms says which those are, no room counts: a name alone is no room.
 *  (that part of the game is written for Vite, so Vite reads it) */
async function drawn() {
  const file = join(HOME, 'src/plan/rooms/all.ts');
  if (!existsSync(file)) return [];
  const { runnerImport } = await import('vite');
  return (await runnerImport(file, { configFile: false, root: HOME, logLevel: 'error' })).module.passing();
}
/** the shares and quests of a folder, and what is wrong with them. The rules are always this checkout's. */
export async function look(folder = HOME) {
  const districts = join(folder, 'districts'), own = (name) => (existsSync(join(folder, 'story', name)) ? join(folder, 'story', name) : join(HOME, 'story', name));
  const goals = new Map();
  for (const file of files(join(HOME, 'src/zone/goals'), '.ts')) { const { default: kind } = await import(file); goals.set(kind.do, kind); }
  const quests = files(join(folder, 'story/quests'), '.json').map(json), soon = Object.keys(json(own('planned.json')));
  const book = { quests, soon, goals, leaves: json(own('leaves.json')), get: (id) => quests.find((q) => q.id === id) };
  const shares = existsSync(districts) ? readdirSync(districts).sort().map((name) => join(districts, name, 'share.json')).filter(existsSync).map(json) : [];
  const known = { quests, foes: json(own('foes.json')), camps: json(own('camp-kinds.json')), rooms: shares.some((s) => s.rooms?.length) ? await drawn() : [] };
  return { shares, known, wrong: [...faults(book), ...shares.flatMap((s) => refused(s, known)), ...clashes(shares)] };
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { in: { type: 'string' } } });
  const { shares, known, wrong } = await look(values.in);
  for (const s of shares.filter((x) => !positionals.length || positionals.includes(x.id))) {
    const gaps = missing(s, known);
    console.log(`${s.id}: ${finished(s) ? 'says it is finished' : `says ${s.done?.length ? `steps ${s.done.join(', ')} are` : 'nothing is'} done`}`);
    for (const step of STEPS) console.log(`  ${step}  ${gaps[step].length ? positionals.length ? gaps[step].join('\n     ') : `${gaps[step].length} missing` : 'whole'}`);
  }
  if (!shares.length) console.log('No share is written yet.');
  if (wrong.length) { console.error(`\nRefused:\n${wrong.map((w) => `  ${w}`).join('\n')}`); process.exitCode = 1; }
}
