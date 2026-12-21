// Text to sounds, for the languages the game speaks.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { guess } from './rules.en.mjs';

const HERE = import.meta.dirname;
/** built tools and trained models live out of the repo: they are made again by train.mjs */
export const CACHE = join(homedir(), '.cache', 'nine-dragon-mouth');
export function tool(name) {
  const bin = join(CACHE, name), src = join(HERE, `${name}.swift`);
  mkdirSync(CACHE, { recursive: true });
  if (!existsSync(bin)) execFileSync('swiftc', ['-O', '-o', bin, src], { stdio: ['ignore', 'ignore', 'inherit'] });
  return bin;
}

let lexicon = null;
function english() {
  if (lexicon) return lexicon;
  lexicon = new Map();
  // (ours last: it wins)
  for (const l of ['lexicon.en.txt', 'lexicon.own.txt'].flatMap((f) => readFileSync(join(HERE, f), 'utf8').split('\n'))) { if (!l || l.startsWith('#')) continue; const i = l.indexOf(' '); lexicon.set(l.slice(0, i), l.slice(i + 1).split('|').map((w) => w.trim().split(/\s+/))); }
  return lexicon;
}
/** what is spoken: acting notes in square brackets are not */
export const spoken = (text) => text.replace(/\[[^\]]*\]/g, ' ').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
/** the English words of a line, as written */
export const englishWords = (text) => (spoken(text).match(/[A-Za-z']+/g) ?? []).map((w) => w.replace(/^'+|'+$/g, '')).filter(Boolean);
const STOP = /[.,!?;:…—，。！？；：、]/;

/**
 * [{ word, ways, pause }] : `pause` is true after a mark where a speaker may stop.
 * `guessed` gathers the English words that were worked out from their spelling.
 */
export function wordsOf(text, lang, guessed = new Set()) {
  const t = spoken(text), out = [];
  if (lang === 'en') {
    for (const m of t.matchAll(/([A-Za-z']+)|([^A-Za-z'\s]+)/g)) {
      if (m[2]) { if (STOP.test(m[2]) && out.length) out.at(-1).pause = true; continue; }
      const w = m[1].toLowerCase().replace(/^'+|'+$/g, '');
      if (!w) continue;
      let ways = english().get(w);
      if (!ways && w.endsWith("'s") && english().has(w.slice(0, -2))) ways = english().get(w.slice(0, -2)).map((p) => [...p, /^(P|T|K|F|TH)$/.test(p.at(-1)) ? 'S' : 'Z']);
      if (!ways) { guessed.add(w); ways = [guess(w)]; }
      out.push({ word: m[1], ways, pause: false });
    }
    return out;
  }
  if (lang === 'cmn') {
    const said = execFileSync(tool('pinyin'), { input: t, encoding: 'utf8' }).trim().split('\n').map((l) => l.split('\t'));
    for (const [ch, py] of said) { if (py) out.push({ word: ch, ways: [mandarin(py)], pause: false }); else if (STOP.test(ch) && out.length) out.at(-1).pause = true; }
    return out;
  }
  throw new Error(`no words for ${lang}`);
}

const INITIAL = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])/;
const FINAL = { a: 'a', o: 'o', e: 'e', ai: 'a i', ei: 'E i', ao: 'a u', ou: 'o u', an: 'a n', en: 'e n', ang: 'a ng', eng: 'e ng', er: 'e er', ong: 'u ng', i: 'i', ia: 'i a', ie: 'i E', iao: 'i a u', iu: 'i o u', ian: 'i E n', in: 'i n', iang: 'i a ng', ing: 'i ng', iong: 'v u ng', u: 'u', ua: 'u a', uo: 'u o', uai: 'u a i', ui: 'u E i', uan: 'u a n', un: 'u e n', uang: 'u a ng', ueng: 'u e ng', v: 'v', ve: 'v E', van: 'v E n', vn: 'v n' };
/** a pinyin syllable without its tone, as sounds */
export function mandarin(py) {
  let s = py.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC').replace(/ü/g, 'v').toLowerCase();
  s = s.replace(/^yu/, 'v').replace(/^yi/, 'i').replace(/^y/, 'i').replace(/^wu/, 'u').replace(/^w/, 'u').replace(/^([jqx])u/, '$1v');
  if (/^v(an|e|n)?$/.test(s) === false) s = s.replace(/^io$/, 'iu').replace(/^iou$/, 'iu').replace(/^uei$/, 'ui').replace(/^uen$/, 'un');
  const c = INITIAL.exec(s)?.[0] ?? '', f = s.slice(c.length);
  if (f === 'i' && /^(zh|ch|sh|r|z|c|s)$/.test(c)) return [c, 'ih'];
  return [...(c ? [c] : []), ...(FINAL[f] ?? 'e').split(' ')];
}
