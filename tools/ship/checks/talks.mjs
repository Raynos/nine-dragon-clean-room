// Talks and voices, as the commit would leave them. The rules are in src/talk/rules.ts.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export default async function talks(changed, { root, tree, folder = join(root, '.vite/ship/tree'), writeOut }) {
  if (!changed.some(({ path }) => /^(?:story\/(?:talks|lines|voices)\/|story\/people\.json$|src\/talk\/)/.test(path))) return [];
  const tool = join(folder, 'tools/talks.mjs');
  writeOut(tree, folder);
  return existsSync(tool) ? (await import(tool)).look(folder).wrong : [];
}
