// The shot lists as one script. shots.js holds what all of them share (helpers,
// `const MEDIA_SHOTS = []` and `const MEDIA_SECTIONS = {}`); every shots/<section>.js
// after it adds its own, so that several people can write shots side by side without
// touching each other's file. Each is a block of its own: a name it declares is its own.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** the source of all shot lists under `tools`, or '' without any */
export function shotsSource(tools) {
  const base = join(tools, 'shots.js'), dir = join(tools, 'shots');
  if (!existsSync(base)) return '';
  const own = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.js')).sort() : [];
  return [readFileSync(base, 'utf8'), ...own.map((f) => `// ${f}\n{\n${readFileSync(join(dir, f), 'utf8')}\n}`)].join('\n');
}
