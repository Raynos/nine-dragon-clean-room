// Which files a file pulls in, through every import, and which of those belong to the old city and story.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../..'), OLD = /^src\/(city|world|cityscape|places|chapter)\//;
export function pulledIn(start: string): Map<string, string> {
  const seen = new Map<string, string>(), todo: [string, string][] = [[resolve(ROOT, start), '']];
  while (todo.length) {
    const [file, from] = todo.pop()!, name = relative(ROOT, file); if (seen.has(name)) continue;
    seen.set(name, from); if (!file.endsWith('.ts')) continue;
    const text = readFileSync(file, 'utf8').replace(/^\s*import\s+type[^;]*;/gm, '');
    const names = [...text.matchAll(/(?:from\s+|import\s*\(\s*|^\s*import\s+)'(\.[^']+)'/gm)].map((m) => m[1]);
    // (import.meta.glob: every file it finds. One star a folder is all the page uses)
    for (const m of text.matchAll(/import\.meta\.glob(?:<[^(]*>)?\('(\.[^'*]*)\*\.ts'\)/g)) for (const f of globbed(resolve(dirname(file), m[1]))) todo.push([f, name]);
    for (const n of names) { const p = resolve(dirname(file), n.split('?')[0]), hit = [p, `${p}.ts`, `${p}/index.ts`].find((f) => existsSync(f) && statSync(f).isFile()); if (hit) todo.push([hit, name]); }
  }
  return seen;
}
const globbed = (dir: string): string[] => readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => resolve(dir, f));
/** every old file it pulls in, and who asked for it */
export const oldOnes = (start: string): string[] => [...pulledIn(start)].filter(([f]) => OLD.test(f)).map(([f, by]) => `${f}, asked for by ${by}`);
