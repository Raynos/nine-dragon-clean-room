// Checks every talk: how long the lines are, that every voice has its caption, and that a skip changes nothing.
//   node tools/talks.mjs               the whole script. Ends with 1 if anything is wrong
//   node tools/talks.mjs --in <folder>    a folder that holds story/, such as a test's
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { check } from '../src/talk/rules.ts';

const HOME = join(import.meta.dirname, '..');
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const inside = (folder, end) => (existsSync(folder) ? readdirSync(folder, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith(end)).sort() : []);

const NAMED = /^([a-z0-9-]+\/[a-z0-9-]+\.[a-z0-9-]+(?:\.[a-z0-9-]+)?)\.\d+\.m4a$/;

export function look(folder = HOME) {
  const talks = join(folder, 'story/talks'), voices = join(folder, 'story/voices');
  const files = inside(talks, '.json'), all = files.map((f) => json(join(talks, f)));
  // the game finds a voice by its name, so anything else in there would never be heard, and never be checked
  const sounds = inside(voices, '').filter((f) => !/^[^/]+\/said\.json$/.test(f) && !f.endsWith('.DS_Store') && statSync(join(voices, f)).isFile());
  const clips = [...new Set(sounds.flatMap((f) => NAMED.exec(f)?.[1] ?? []))];
  const outside = join(folder, 'story/lines'), homes = inside(outside, '.json'), lines = homes.map((f) => json(join(outside, f)));
  const quests = join(folder, 'story/quests'), steps = inside(quests, '.json').map((f) => json(join(quests, f))).flatMap((q) => (q.steps ?? []).map((s) => `${q.id}/${s.id}`));
  const found = check(all, json(join(folder, 'story/people.json')), clips, Object.assign({}, ...inside(voices, '/said.json').map((f) => json(join(voices, f)))), lines, steps);
  for (const f of sounds) if (!NAMED.test(f)) found.wrong.push(`story/voices/${f}: is not named <quest>/<talk>.<line>.<take>.m4a, so the game would never play it.`);
  homes.forEach((f, i) => { if (`${lines[i].quest}.json` !== f) found.wrong.push(`story/lines/${f}: its quest inside is "${lines[i].quest}". The two must be the same.`); });
  files.forEach((f, i) => { if (all[i].id !== f.replace(/\.json$/, '')) found.wrong.push(`story/talks/${f}: its name inside is "${all[i].id}". The two must be the same.`); });
  return { ...found, talks: all.length, clips: clips.length, outside: lines.reduce((n, l) => n + l.scenes.reduce((m, s) => m + s.lines.filter((x) => x.who).length, 0), 0) };
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { in: { type: 'string' } } });
  const { wrong, notes, talks, clips, outside } = look(values.in);
  console.log(`${talks} talks, ${outside} lines outside them and ${clips} voices looked at.`);
  if (notes.length) console.log(`For a writer to look at:\n${notes.map((n) => `  ${n}`).join('\n')}`);
  if (wrong.length) { console.error(`Refused:\n${wrong.map((w) => `  ${w}`).join('\n')}`); process.exitCode = 1; }
}
