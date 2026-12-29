// Who has signed to draw which of the city's parts in place of its plain boxes, read from a tree's own files (src/zone/city/painted.ts says how one signs):
//   src/zone/city/painters/*.ts      paints({ kinds: [...] }): these kinds are drawn by real parts
//   src/fronts/**/*.ts               fills('shop', …): what is in the holes of a front, and whether that is still a picture behind glass
//   src/look/near/slot.ts, near.ts   the near material: a real surface on the plain box, from close by only
//   src/look/parts/panes.ts          room-behind: rooms behind glass that are no picture
// It reads the text and runs nothing. So it knows what is signed for, and not whether that works, or how it looks.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; }) : []);
/** a file without its comments: half of them show how one signs */
const code = (path) => readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}(,])\/\/.*$/gm, '$1');
/** the names in `const X = { 'a b': …, c: … }`: its own, and not those inside them */
function keysOf(text, name) {
  const m = new RegExp(`const ${name}\\b[^=]*=\\s*\\{`).exec(text), keys = []; if (!m) return []; let deep = 0;
  for (let i = m.index + m[0].length - 1; i < text.length; i++) {
    const c = text[i];
    if (deep === 1 && /[\s,{]/.test(text[i - 1])) { const k = /^(?:'([^']+)'|([A-Za-z]\w*))\s*:/.exec(text.slice(i, i + 60)); if (k) { keys.push(k[1] ?? k[2]); i += k[0].length - 1; continue; } }
    if ('{[('.includes(c)) deep++; else if ('}])'.includes(c)) { if (!--deep) return keys; } else if (c === "'") { const end = text.indexOf("'", i + 1); if (end < 0) return []; i = end; }
  }
  return [];
}
/** the kinds one file signs for; null: it says so in a way that this can't read */
function kindsIn(text) {
  const table = /kinds:\s*Object\.keys\((\w+)\)/.exec(text); if (table) { const keys = keysOf(text, table[1]); return keys.length ? keys : null; }
  // Overlay painters have a real, empty list. They claim none of the surfaces below them.
  const said = /paints\(\s*\{[\s\S]*?kinds:\s*\[([\s\S]*?)\]/.exec(text)?.[1]; if (said === undefined || /[^\s,]/.test(said.replace(/'[^']+'/g, ''))) return null; return [...said.matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

/** What the tree `root` draws with real parts. `faults`: what this couldn't read, never left out in silence */
export function painters(root) {
  const is = { kinds: new Map(), fills: new Map(), near: null, behind: false, faults: [] }, short = (p) => p.slice(root.length + 1);
  for (const p of files(join(root, 'src/zone/city/painters'))) {
    const text = code(p); if (!/export default/.test(text)) continue; const kinds = kindsIn(text);
    if (kinds) for (const k of kinds) is.kinds.set(k, short(p)); else is.faults.push(`${short(p)}: can't read what it signs for. Write \`kinds\` as a plain list, or as Object.keys of a list in the same file`);
  }
  // (a lane's own part, in parts/, takes the place of the first one: so those last)
  const all = files(join(root, 'src/fronts')), last = (p) => p.includes('/fronts/parts/');
  for (const p of [...all.filter((f) => !last(f)), ...all.filter(last)]) for (const part of code(p).split(/^(?=.*\b(?:fills|hangs)\(\s*')/m)) { const m = /^.*?\bfills\(\s*'(\w+)'/.exec(part); if (m) is.fills.set(m[1], { file: short(p), own: last(p), picture: /\.pane\(|(?<!\w)glass\(/.test(part) }); }
  const near = join(root, 'src/look/near/near.ts');
  if (existsSync(near) && existsSync(join(root, 'src/look/near/slot.ts'))) { const its = keysNumbered(code(near)); if (its.length) is.near = new Set(its); else is.faults.push('src/look/near/near.ts: its table KINDS isn\'t where it was'); }
  const panes = join(root, 'src/look/parts/panes.ts'); is.behind = existsSync(panes) && /from\s+'\.\/room-behind'/.test(code(panes)); return is;
}
const keysNumbered = (text) => [...(/const KINDS\b[^=]*=\s*\{([^}]*)\}/.exec(text)?.[1] ?? '').matchAll(/(\d+)\s*:/g)].map((m) => Number(m[1]));

/** several trees as if all were in: [{ name, has }] */
export function together(all) {
  const is = { kinds: new Map(), fills: new Map(), near: null, behind: false, faults: [] };
  for (const { name, has } of all) {
    for (const [k, f] of has.kinds) is.kinds.set(k, `${name}: ${f}`);
    for (const [k, f] of has.fills) if (!is.fills.has(k) || f.own) is.fills.set(k, { ...f, file: `${name}: ${f.file}` });
    if (has.near) is.near = has.near; is.behind ||= has.behind; is.faults.push(...has.faults.map((f) => `${name}: ${f}`));
  }
  return is;
}
