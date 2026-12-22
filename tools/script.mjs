// Holds the script as data against the mission files, line by line, and names both places where they differ.
//   node tools/script.mjs            every mission. Ends with 1 if a line is missing, changed or added on one side only
//   node tools/script.mjs m4 m5      only these
//   node tools/script.mjs --take     a line the story's editor changed: the data takes the mission's words over
//   node tools/script.mjs --in <folder>    a folder that holds story/ and the mission files, such as a test's
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { compare } from './script/compare.mjs';
import { read } from './script/read.mjs';

const HOME = join(import.meta.dirname, '..'), BOOK = 'docs/research/v2-for-real/story-v2';
const text = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : '');
const json = (path) => (existsSync(path) ? JSON.parse(text(path)) : undefined);

export function look(folder = HOME, only = []) {
  const wrong = [], missing = [], takes = [], names = text(join(folder, BOOK, 'NAMES.md'));
  const people = json(join(folder, 'story/people.json')) ?? {}, left = json(join(folder, 'tools/script/left-out.json')) ?? {};
  const files = existsSync(join(folder, BOOK, 'missions')) ? readdirSync(join(folder, BOOK, 'missions')).filter((f) => /^m\d.*\.md$/.test(f)).sort() : [];
  let held = 0, moved = 0;
  for (const file of files) {
    const md = text(join(folder, BOOK, 'missions', file)), missions = read(md), rows = md.split('\n');
    const starts = missions.map((m) => rows.findIndex((r) => new RegExp(`^#+ ${m.id.toUpperCase()}\\. `).test(r)));
    missions.forEach((m, n) => {
      if (only.length && !only.includes(m.id)) return;
      const home = join(folder, 'story/talks', m.id), talks = existsSync(home) ? readdirSync(home).filter((f) => f.endsWith('.json')).sort().map((f) => [`story/talks/${m.id}/${f}`, join(home, f)]) : [];
      const at = [...talks, [`story/lines/${m.id}.json`, join(folder, 'story/lines', `${m.id}.json`)], [`story/quests/${m.id}.json`, join(folder, 'story/quests', `${m.id}.json`)]];
      const data = { talks: talks.map(([, path]) => json(path)), lines: json(at.at(-2)[1]), quest: json(at.at(-1)[1]) };
      if (!data.quest) { missing.push(m.id); return; }
      moved++;
      const found = compare(m, data, { people, left: left[m.id], names, telling: rows.slice(starts[n], starts[n + 1]).join(' ') });
      held += found.held;
      for (const w of found.wrong) {
        // (the row in the data is looked up by the last part of its name)
        const [home_, id] = w.at ? (/^(\S+?)\.(.+)$/.exec(w.at)?.slice(1) ?? [w.at.split(' ')[0], '']) : [], where = home_ && at.find(([name]) => name.endsWith(`${home_}.json`) || name === `story/lines/${home_.split('/')[0]}.json`);
        const row = where && id ? text(where[1]).split('\n').findIndex((r) => r.includes(`"${id.split('.').at(-1)}"`)) + 1 : 0;
        wrong.push(`${m.id}: ${[w.row && `${file}:${w.row}`, where && `${where[0]}${row ? `:${row}` : ''} (${w.at})`].filter(Boolean).join(' and ')}${w.row || where ? ': ' : ''}${w.why}`);
        if (w.moved && where) {
          // (a talk may run over several scenes: the one that the mission does not have any more is the one with the new name)
          const parts = w.moved.from.replace(/^missions\/\S+, M\d+, /, '').split(' / '), gone = parts.filter((p) => !m.units.some((u) => u.scene === p));
          if (gone.length === 1) takes.push({ path: where[1], from: gone[0], to: w.moved.to, at: w.at, scene: true });
        }
        if (w.take && where) takes.push({ path: where[1], from: w.take[0], to: w.take[1], at: w.at });
      }
    });
  }
  return { wrong, missing, held, moved, takes };
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({ options: { in: { type: 'string' }, take: { type: 'boolean' } }, allowPositionals: true });
  let { wrong, missing, held, moved, takes } = look(values.in, positionals);
  if (values.take && takes.length) {
    for (const { path, from, to, at, scene } of takes) {
      if (scene) {
        const was = text(path), now = was.replace(/"from": "(?:[^"\\]|\\.)*"/g, (s) => s.replace(JSON.stringify(from).slice(1, -1), () => JSON.stringify(to).slice(1, -1)));
        if (now !== was) { writeFileSync(path, now); console.log(`${at}: its scene "${from}" is now "${to}".`); }
        continue;
      }
      const was = text(path), key = `"text": ${JSON.stringify(from)}`;
      if (was.split(key).length !== 2) { console.log(`${at}: its words are there more than once. Change it by hand.`); continue; }
      writeFileSync(path, was.replace(key, () => `"text": ${JSON.stringify(to)}`));
      console.log(`${at}: "${from}" is now "${to}".`);
    }
    ({ wrong, missing, held, moved } = look(values.in, positionals));
  }
  console.log(`${moved} missions held against their data, ${held} lines, goals and signs.${missing.length ? ` Not moved over yet: ${missing.join(', ')}.` : ''}`);
  if (wrong.length) { console.error(`They differ:\n${wrong.map((w) => `  ${w}`).join('\n')}`); process.exitCode = 1; }
}
