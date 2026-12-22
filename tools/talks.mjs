// Checks every talk: how long the lines are, that every voice has its caption, and that a skip changes nothing.
//   node tools/talks.mjs               the whole script. Ends with 1 if anything is wrong
//   node tools/talks.mjs --in <folder>    a folder that holds story/, such as a test's
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { check } from '../src/talk/rules.ts';

const HOME = join(import.meta.dirname, '..');
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const inside = (folder, end) => (existsSync(folder) ? readdirSync(folder, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith(end)).sort() : []);

export function look(folder = HOME) {
  const talks = join(folder, 'story/talks'), voices = join(folder, 'story/voices'), said = join(voices, 'said.json');
  const files = inside(talks, '.json'), all = files.map((f) => json(join(talks, f)));
  const clips = [...new Set(inside(voices, '.m4a').map((f) => f.replace(/\.\d+\.m4a$/, '')))];
  const found = check(all, json(join(folder, 'story/people.json')), clips, existsSync(said) ? json(said) : {});
  files.forEach((f, i) => { if (all[i].id !== f.replace(/\.json$/, '')) found.wrong.push(`story/talks/${f}: its name inside is "${all[i].id}". The two must be the same.`); });
  return { ...found, talks: all.length, clips: clips.length };
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { in: { type: 'string' } } });
  const { wrong, notes, talks, clips } = look(values.in);
  console.log(`${talks} talks and ${clips} voices looked at.`);
  if (notes.length) console.log(`For a writer to look at:\n${notes.map((n) => `  ${n}`).join('\n')}`);
  if (wrong.length) { console.error(`Refused:\n${wrong.map((w) => `  ${w}`).join('\n')}`); process.exitCode = 1; }
}
