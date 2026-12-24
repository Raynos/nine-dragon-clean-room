// Everything a worker's script is made of, by its content: a part of the name under which its answers are kept (store.mjs). Whatever can't be followed to its file throws, and then
// nothing of that script is kept. The sources are read with Vite's parser: a search by patterns took the /* in '../../districts/*/shapes.ts' for a comment, and lost every district.
import { createHash } from 'node:crypto';
import { globSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

const ENDS = ['', '.ts', '.tsx', '.js', '.mjs', '.json', '/index.ts'], isFile = (f) => { try { return statSync(f).isFile(); } catch { return false; } };
let parse; const parser = async () => (parse ??= (await import('vite')).parseSync);
const word = (n) => (n?.type === 'Literal' && typeof n.value === 'string' ? n.value : n?.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : null), meta = (n, name) => n?.type === 'MemberExpression' && n.object?.type === 'MetaProperty' && n.property?.name === name;
/** what a source brings in when it runs: `lazy`: only if somebody asks for it then */
export async function brings(file, code) {
  const { program, errors } = (await parser())(file, code), all = []; if (errors.length) throw new Error(`${basename(file)} can't be read: ${errors[0].message}`);
  const must = (what) => { if (what === null) throw new Error(`${basename(file)} works out the name of what it brings`); return what; };
  const look = (n) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(look); return; } if (typeof n.type !== 'string') return;
    if ((n.type === 'ImportDeclaration' || n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration') && n.source) { const kinds = n.specifiers ?? []; if (n.importKind !== 'type' && n.exportKind !== 'type' && !(kinds.length && kinds.every((s) => s.importKind === 'type' || s.exportKind === 'type'))) all.push({ what: n.source.value }); return; }
    if (n.type === 'ImportExpression') all.push({ what: must(word(n.source)), lazy: true });
    if (n.type === 'NewExpression' && n.callee?.name === 'URL' && meta(n.arguments[1], 'url')) all.push({ what: must(word(n.arguments[0])) });
    if (n.type === 'CallExpression' && meta(n.callee, 'glob')) { const [from, how] = n.arguments, eager = !!how?.properties?.some((p) => p.key?.name === 'eager' && p.value?.value === true); for (const p of from.type === 'ArrayExpression' ? from.elements : [from]) all.push({ what: must(word(p)), glob: true, lazy: !eager }); }
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') look(n[k]);
  };
  look(program); return all;
}
const known = new Map(), sign = (file) => { const s = statSync(file); return `${s.mtimeMs} ${s.size} ${s.ino}`; };
/** by the file as it is on the disk now: what it says, and what it brings */
async function read(file) {
  const now = sign(file), had = known.get(file); if (had?.now === now) return had; const bytes = readFileSync(file), is = { now, sum: createHash('sha256').update(bytes).digest('hex'), brings: /\.(ts|tsx|js|mjs)$/.test(file) ? await brings(file, bytes.toString('utf8')) : [] }; known.set(file, is); return is;
}
/** its files, all the way down. `skips`: of what is only brought when somebody asks, whatever is left out, for whoever asks names it himself. `leaves`: files left out in any case */
export async function filesOf(entries, { skips = () => false, leaves = () => false } = {}) {
  const seen = new Map(), packages = new Set(), todo = [entries].flat().map((f) => resolve(f));
  while (todo.length) {
    const file = todo.pop(); if (seen.has(file) || leaves(file)) continue; const is = await read(file); seen.set(file, is.sum);
    for (const { what, glob, lazy } of is.brings) {
      const name = what.replace(/\?.*$/, ''); if (/^(node|virtual):/.test(name) || !/^[./!]/.test(name)) { packages.add(name); continue; } if (name.startsWith('!')) continue;
      const at = resolve(dirname(file), name), found = glob ? globSync(at) : [ENDS.map((e) => at + e).find(isFile)]; if (!glob && !found[0]) throw new Error(`${basename(file)} brings ${what}, which is not there`);
      todo.push(...found.filter((f) => !(lazy && skips(f))));
    }
  }
  return { files: seen, packages: [...packages].sort() };
}
/** One name for all of it. `lock`: the file that says which packages these are; `and`: another script of whose files all count */
export async function nameOf(entries, { root, lock, skips, leaves, and } = {}) {
  const one = await filesOf(entries, { skips, leaves }), two = and ? await filesOf(and, { skips }) : null, files = new Map([...one.files, ...(two?.files ?? [])]), packages = [...new Set([...one.packages, ...(two?.packages ?? [])])].sort(), h = createHash('sha256'); for (const f of [...files.keys()].sort()) h.update(`${f.slice(root.length)} ${files.get(f)}\n`); if (packages.length) h.update(`${packages.join()} ${(await read(lock)).sum}`); return h.digest('hex');
}
/** The same for a script that is built already: itself, and every file of the build that it names, all the way down */
export async function builtName(folder, script) {
  if (!isFile(join(folder, script))) throw new Error(`${script} is not there`); const seen = new Set(), todo = [script], h = createHash('sha256');
  while (todo.length) { const name = todo.pop(), file = join(folder, name); if (seen.has(name) || !isFile(file)) continue; seen.add(name); if (/\.js$/.test(name)) for (const [is] of readFileSync(file, 'utf8').matchAll(/[\w.-]+-[\w-]{8}\.\w+/g)) todo.push(is); }
  for (const n of [...seen].sort()) h.update(`${n} ${createHash('sha256').update(readFileSync(join(folder, n))).digest('hex')}\n`); return h.digest('hex');
}
