// Which tests reach a file, by following imports.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const IMPORT = /(?:from|import)\s*\(?\s*['"](\.[^'"?]*)/g;

/** Every import between the code files: Map of file to the files it imports. */
function imports(folder) {
  const code = ['src', 'pages', 'tools', 'tests'].filter((top) => existsSync(join(folder, top))).flatMap((top) =>
    readdirSync(join(folder, top), { recursive: true }).filter((name) => /\.(?:m?[jt]s|json)$/.test(name) && !name.includes('node_modules')).map((name) => `${top}/${name}`));
  const known = new Set(code);
  return new Map(code.map((file) => [file, file.endsWith('.json') ? [] : [...readFileSync(join(folder, file), 'utf8').matchAll(IMPORT)].flatMap(([, to]) => {
    const at = relative(folder, resolve(folder, dirname(file), to));
    return ['', '.ts', '.mjs', '/index.ts'].map((end) => at + end).filter((path) => known.has(path)).slice(0, 1);
  })]));
}

/** These files and everything they import, however far away, in order of name. */
export function filesOf(files, folder) {
  const all = imports(folder), found = new Set(files);
  for (const file of found) for (const to of all.get(file) ?? []) found.add(to);
  return [...found].sort();
}

/** The tests that import one of these files, however far away. The nearest first: [{ test, steps }]. */
export function testsOf(files, folder) {
  const users = new Map();
  for (const [file, all] of imports(folder)) for (const to of all) users.set(to, [...(users.get(to) ?? []), file]);
  const steps = new Map(files.map((file) => [file, 0]));
  for (const [file, far] of steps) for (const user of users.get(file) ?? []) if (!steps.has(user)) steps.set(user, far + 1);
  return [...steps].filter(([file]) => file.endsWith('.test.ts')).map(([test, far]) => ({ test, steps: far }))
    .sort((a, b) => a.steps - b.steps || a.test.localeCompare(b.test));
}
