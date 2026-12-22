// Which tests reach a file, by following imports.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const IMPORT = /(?:from|import)\s*\(?\s*['"](\.[^'"?]*)/g;

/** The tests that import one of these files, however far away. The nearest first: [{ test, steps }]. */
export function testsOf(files, folder) {
  const users = new Map();
  const code = ['src', 'pages', 'tools', 'tests'].filter((top) => existsSync(join(folder, top))).flatMap((top) =>
    readdirSync(join(folder, top), { recursive: true }).filter((name) => /\.m?[jt]s$/.test(name) && !name.includes('node_modules')).map((name) => `${top}/${name}`));
  const known = new Set(code);
  for (const file of code) {
    for (const [, to] of readFileSync(join(folder, file), 'utf8').matchAll(IMPORT)) {
      const at = relative(folder, resolve(folder, dirname(file), to));
      const found = ['', '.ts', '.mjs', '/index.ts'].map((end) => at + end).find((path) => known.has(path));
      if (found) users.set(found, [...(users.get(found) ?? []), file]);
    }
  }
  const steps = new Map(files.map((file) => [file, 0]));
  for (const [file, far] of steps) for (const user of users.get(file) ?? []) if (!steps.has(user)) steps.set(user, far + 1);
  return [...steps].filter(([file]) => file.endsWith('.test.ts')).map(([test, far]) => ({ test, steps: far }))
    .sort((a, b) => a.steps - b.steps || a.test.localeCompare(b.test));
}
