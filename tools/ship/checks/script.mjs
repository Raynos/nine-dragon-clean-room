// The script as data against the mission files, as the commit would leave them. See tools/script.mjs.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export default async function script(changed, { root, tree, writeOut }) {
  if (!changed.some(({ path }) => /^(?:story\/(?:talks|lines|quests)\/|story\/people\.json$|tools\/script|docs\/research\/v2-for-real\/story-v2\/(?:missions\/|NAMES\.md$))/.test(path))) return [];
  const folder = join(root, '.vite/ship/tree'), tool = join(folder, 'tools/script.mjs');
  writeOut(tree, folder);
  if (!existsSync(tool)) return [];
  const { wrong } = (await import(tool)).look(folder);
  return wrong.length ? [...wrong, 'The mission files and the data say different things. If the mission file is right, node tools/script.mjs --take puts its words into the data. Then ship both.'] : [];
}
