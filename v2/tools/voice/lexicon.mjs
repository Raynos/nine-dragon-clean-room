// Writes lexicon.en.txt: how the words of our lines (and of the trainer's sentences) sound, out of CMUdict.
// The dictionary itself stays out of the repo, in ~/.cache/nine-dragon-mouth/cmudict; it is fetched the first time.
//   node v2/tools/voice/lexicon.mjs        (build.mjs says when a line has a word that is in no list)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { line, LINES } from '../../src/audio/voices/lines.ts';
import { CACHE, englishWords } from './words.mjs';

const DIR = join(CACHE, 'cmudict'), FROM = 'https://raw.githubusercontent.com/cmusphinx/cmudict/master';
mkdirSync(DIR, { recursive: true });
for (const f of ['cmudict.dict', 'LICENSE']) if (!existsSync(join(DIR, f))) execFileSync('curl', ['-sSfL', '--max-time', '120', '-o', join(DIR, f), `${FROM}/${f}`]);

const all = new Map();
for (const l of readFileSync(join(DIR, 'cmudict.dict'), 'utf8').split('\n')) {
  const [w, ...s] = l.replace(/#.*/, '').trim().split(/\s+/);
  if (!w) continue;
  // stress is not kept, but for the weak vowel: it is another sound
  const word = w.replace(/\(\d+\)$/, ''), way = s.map((p) => (p === 'AH0' ? 'AX' : p.replace(/\d/, ''))).join(' '), ways = all.get(word) ?? [];
  if (!ways.includes(way)) ways.push(way);
  all.set(word, ways);
}
const texts = [...Object.keys(LINES).map(line).filter((l) => l.lang === 'en').map((l) => l.text), ...readFileSync(join(import.meta.dirname, 'sentences.txt'), 'utf8').split('\n')];
const words = [...new Set(texts.flatMap(englishWords).flatMap((w) => [w.toLowerCase(), w.toLowerCase().replace(/'s$/, '')]))].filter((w) => all.has(w)).sort();
const licence = readFileSync(join(DIR, 'LICENSE'), 'utf8').trim().split('\n').map((l) => `#   ${l}`.trimEnd()).join('\n');
writeFileSync(join(import.meta.dirname, 'lexicon.en.txt'), `# Made by lexicon.mjs; do not edit. How English words sound, in ARPAbet, | between two ways: ${words.length} entries of the
# CMU Pronouncing Dictionary (github.com/cmusphinx/cmudict), without stress marks, AX for an unstressed AH.
# What it lacks, and weak forms, are in lexicon.own.txt, which wins.
#
${licence}
${words.map((w) => `${w} ${all.get(w).join(' | ')}`).join('\n')}
`);
console.log(`${words.length} words of ${all.size}`);
