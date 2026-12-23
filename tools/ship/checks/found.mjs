// Files found by their folder, as the commit would leave them: each has what its loader asks for (../found.mjs). What was wrong on main before stops nobody else.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export default async function found(changed, { root, tree, writeOut }) {
  const code = new Set(changed.map(({ path }) => path).filter((path) => /^(?:src|pages)\/.*\.ts$/.test(path)));
  if (!code.size || !existsSync(join(root, 'node_modules/vite'))) return [];
  const folder = join(root, '.vite/ship/tree');
  writeOut(tree, folder);
  return (await import('../found.mjs')).look(folder, code);
}
