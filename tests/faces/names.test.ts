// Whoever is to wear a finished head gets it by the name of its folder in src/faces/heads. A name without a folder is only a warning in the page, and he keeps the plain head: so it was with Foreman
// Wu in the last film (24 December 2026). Here every call in the game is read, and every name that can come to it.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const HEADS = readdirSync('src/faces/heads', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const FILES = ['src', 'pages/one'].flatMap((d) => readdirSync(d, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => join(d, f)));
const text = new Map(FILES.map((f) => [f, readFileSync(f, 'utf8')])), all = (s: string, r: RegExp): string[] => [...s.matchAll(r)].map((m) => m[1]!);

/** what stands between the call's brackets, piece by piece */
function pieces(s: string, i: number): string[] {
  const out: string[] = []; let deep = 0, from = i, quote = ''; for (; i < s.length; i++) {
    const c = s[i]!; if (quote) { if (c === quote) quote = ''; continue; }
    if ('\'"`'.includes(c)) quote = c; else if ('([{'.includes(c)) deep++; else if (')]}'.includes(c)) { if (!deep) return [...out, s.slice(from, i).trim()]; deep--; } else if (c === ',' && !deep) { out.push(s.slice(from, i).trim()); from = i + 1; }
  } return out;
}
/** the names a file hands on under another word: in a role, in a table of its own, or to a helper that puts somebody there */
const handed = (s: string): string[] => [...all(s, /\b(?:face|head): '([a-z-]+)'/g), ...all(s, /\.\.\.OWN\.\w+, id: '([a-z-]+)'/g), ...all(s, /\bconst HEAD = '([a-z-]+)'/g), ...(s.match(/\bconst HEADS\b[^;]*/g) ?? []).flatMap((x) => all(x, /[:,] '([a-z-]+)'/g)), ...all(s, /\b(?:put|add)\([A-Z][^()]*, '([a-z-]+)'\)/g)];
/** the names come from other files: whose roles have a face, whose stalls a head, who carries the coffin, and who she is that is fought again */
const ELSEWHERE: Readonly<Record<string, (f: string) => boolean>> = { 'src/zone/stories/cast.ts': (f) => f.startsWith('src/one/stories/'), 'src/zone/shops/stand.ts': (f) => /^src\/zone\/open\/(shops|food|clothes)\.ts$/.test(f), 'src/one/m8/carry.ts': (f) => f === 'src/one/m8/answers.ts', 'src/zone/rematches/madam-rain.ts': (f) => f === 'src/one/m4/rain.ts' };
/** they only hand on what they are given, and are read where they are called */
const THROUGH = ['src/one/standing.ts', 'src/one/m2/heads.ts'], NOODLE_MAN = 'src/zone/shops/noodle-man.ts';

it('knows a head for every name that somebody is to wear one by', () => {
  const wrong: string[] = [], blind: string[] = []; let read = 0;
  for (const [file, s] of text) for (const m of s.matchAll(/(?<![\w.]|function )(?:headed|Worn\.on|head)\(/g)) {
    if (THROUGH.includes(file) || (m[0] === 'head(' && !/import \{ head \}/.test(s))) continue; const by = pieces(s, m.index + m[0].length)[1]; if (!by) continue; read++;
    const plain = /^'([a-z-]+)'$/.exec(by)?.[1], names = plain ? [plain] : by === 'ID' ? all(s, /\bconst ID = '([a-z-]+)'/g) : by === 'HEAD' ? handed(text.get(NOODLE_MAN)!) : ELSEWHERE[file] ? [...text].filter(([f]) => ELSEWHERE[file]!(f)).flatMap(([, x]) => handed(x)) : handed(s);
    if (!names.length) blind.push(`${file}: ${by}`); for (const n of names) if (!HEADS.includes(n)) wrong.push(`${file}: ${n}`);
  }
  expect(read, 'calls that were read').toBeGreaterThan(60); expect(blind, 'nobody knows which names come here').toEqual([]); expect([...new Set(wrong)], 'no folder of that name').toEqual([]);
});
