// Quests and shares, as the commit would leave them: one that claims to be whole and is not is refused.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export default async function zone(changed, { root, tree, writeOut }) {
  if (!changed.some(({ path }) => /^(?:story|districts)\/.*\.json$/.test(path))) return [];
  const folder = join(root, '.vite/ship/tree');
  writeOut(tree, folder);
  // (the rules as the commit has them)
  const tool = join(folder, 'tools/shares.mjs');
  return existsSync(tool) ? (await (await import(tool)).look(folder)).wrong : [];
}
