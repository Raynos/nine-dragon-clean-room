// The types of the whole game, on the commit as it will be. Mistakes that were on main already do
// not stop anybody else: only new ones are refused.
import { spawnSync } from 'node:child_process';
import { existsSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { remembers } from '../tsc.mjs';

const TOUCHES = /\.(?:ts|tsx|mts)$|(?:^|\/)(?:tsconfig[^/]*|package)\.json$|^(?:src|tests|tools|pages|story|districts)\/.*\.json$/;
// Pictures and films have no types, and they are most of the repository.
const HEAVY = ['docs/mockups', 'docs/research'];

function mistakes(folder, root) {
  const packages = join(root, 'node_modules');
  if (!existsSync(join(folder, 'node_modules'))) symlinkSync(packages, join(folder, 'node_modules'));
  const { words, keep } = remembers(folder, join(root, '.vite/types-ship.tsbuildinfo'));
  const done = spawnSync(process.execPath, [join(packages, 'typescript/bin/tsc'), ...words], { cwd: folder, encoding: 'utf8', maxBuffer: 1 << 28 });
  keep();
  if (done.status === 0) return [];
  const lines = done.stdout.split('\n').filter((line) => /error TS\d+/.test(line));
  return lines.length ? lines : [`the type checker did not run: ${done.stderr || done.stdout || done.error}`];
}
const plain = (line) => line.replace(/\(\d+,\d+\)/, '');

export default function types(changed, { root, tree, base, writeOut, say }) {
  if (!changed.some(({ path }) => TOUCHES.test(path))) return [];
  if (!existsSync(join(root, 'node_modules/typescript'))) return ['node_modules is missing. Run: pnpm install --frozen-lockfile'];
  const folder = join(root, '.vite/ship/tree');
  writeOut(tree, folder, HEAVY);
  if (!existsSync(join(folder, 'tsconfig.json'))) return [];
  const now = mistakes(folder, root);
  if (!now.length) return [];
  const before = new Set(mistakes(writeOut(base, folder, HEAVY), root).map(plain));
  const fresh = now.filter((line) => !before.has(plain(line)));
  if (!fresh.length) say(`Note: main already had ${now.length} type mistakes. Tell the lead.`);
  return fresh;
}
