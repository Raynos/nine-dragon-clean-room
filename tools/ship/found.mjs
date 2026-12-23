// Files that are found by their folder have what their loader asks for: a file in src/zone/open must be a part, one in src/one/stories/<place> a story.
// (23 December 2026: a file of plain sums in src/zone/open. Its types were right and its test was green, and the city said that it goes on without it.)
//
//   node tools/ship/found.mjs     about a second. tools/ship.mjs does it before each commit
//
// What a loader asks for stands in its own line: `import: 'load'`, or the names in glob<{ story: Story }>. A name with a ? and a type `X | undefined` may be missing.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseSync } from 'vite';

/** from its opening bracket on: up to the one that closes it, without both. (An arrow in a type is no bracket) */
function inside(text, start, open, shut) { for (let i = start, deep = 0; i < text.length; i++) { if (text[i] === open) deep++; else if (text[i] === shut && text[i - 1] !== '=' && !--deep) return text.slice(start + 1, i); } return ''; }
const ANY = { '**/': '(?:.*/)?', '**': '.*', '*': '[^/]*', '{': '(?:', '}': ')', ',': '|' }, reg = (glob) => new RegExp(`^${glob.replace(/\*\*\/|\*\*|[*{},]|[.+?^$()|[\]\\]/g, (c) => ANY[c] ?? `\\${c}`)}$`);

/** every glob of this file that finds code: { fits(path), names }, `names` being the exports it needs */
export function asksOf(path, text) {
  return [...text.matchAll(/import\.meta\.glob\s*(?=[<(])/g)].flatMap(({ index, 0: { length } }) => {
    const at = index + length, type = text[at] === '<' ? inside(text, at, '<', '>') : '', call = inside(text, type ? at + type.length + 2 : at, '(', ')'), options = /,\s*(\{[^}]*\})\s*$/.exec(call)?.[1] ?? '';
    const globs = [...(options ? call.slice(0, call.lastIndexOf(options)) : call).matchAll(/'([^']+)'/g)].map(([, g]) => ({ not: g.startsWith('!'), is: reg(posix.join(posix.dirname(path), g.replace(/^!/, ''))), code: g.endsWith('.ts') }));
    if (!globs.some((g) => g.code) || /query:/.test(options)) return [];
    const one = /import:\s*'(\w+)'/.exec(options)?.[1], names = one ? (/\|\s*undefined\s*$/.test(type) ? [] : [one]) : type.startsWith('{') ? topNames(type) : [];
    return names.length ? [{ names, fits: (file) => file !== path && globs.some((g) => !g.not && g.is.test(file)) && !globs.some((g) => g.not && g.is.test(file)) }] : [];
  });
}
/** the names in `{ a: X; b?: Y }` that must be there */
function topNames(type) { let deep = 0, flat = ''; for (const c of type) { if (/[{([<]/.test(c)) deep++; if (deep === 1) flat += c; if (/[})\]>]/.test(c)) deep--; } return [...flat.matchAll(/[{;,]\s*(\w+)\s*:/g)].map(([, name]) => name); }

/** the names a file exports; null: it hands on another file's, and that isn't followed */
export function exportsOf(path, text) { const all = parseSync(path, text).module.staticExports.flatMap((e) => e.entries); return all.some((e) => e.importName.kind === 'AllButDefault') ? null : new Set(all.filter((e) => !e.isType).map((e) => (e.exportName.kind === 'Default' ? 'default' : e.exportName.name))); }

/** What is wrong in this folder. `only`: just what these files have to do with */
export function look(folder, only = null) {
  const code = ['src', 'pages'].filter((top) => existsSync(join(folder, top))).flatMap((top) => readdirSync(join(folder, top), { recursive: true }).filter((n) => n.endsWith('.ts')).map((n) => `${top}/${n.replaceAll('\\', '/')}`)), wrong = [], texts = new Map(), read = (path) => { if (!texts.has(path)) texts.set(path, readFileSync(join(folder, path), 'utf8')); return texts.get(path); }, has = new Map();
  for (const loader of code) for (const { names, fits } of read(loader).includes('import.meta.glob') ? asksOf(loader, read(loader)) : []) for (const path of code) {
    if ((only && !only.has(path) && !only.has(loader)) || !fits(path)) continue; if (!has.has(path)) has.set(path, exportsOf(path, read(path))); const mine = has.get(path), gone = mine ? names.filter((n) => !mine.has(n)) : [];
    if (gone.length) wrong.push(`${path}: ${loader} loads every file of ${dirname(path)} that is called so, and asks it for \`${gone.join('`, `')}\`, which it does not export. If it is something else, put it into another folder.`);
  }
  // (looksOf in src/zone/city/district.ts, and only once somebody comes near)
  for (const card of code) { const m = /^(src\/districts\/[^/]+)\/card\.ts$/.exec(card), its = `${m?.[1]}/look.ts`; if (m && !code.includes(its) && (!only || only.has(card) || only.has(its))) wrong.push(`${card}: this district has no look.ts. src/zone/city/district.ts asks for one as soon as there is a card.`); }
  return wrong;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) { const wrong = look(join(import.meta.dirname, '../..')); for (const line of wrong) console.log(line); console.log(wrong.length ? `${wrong.length} wrong. The game would go on without them, or not start.` : 'Every file found by its folder has what its loader asks for.'); process.exitCode = wrong.length ? 1 : 0; }
