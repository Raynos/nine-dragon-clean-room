// The game's own code in a handful of files. A first visit fetched 559 scripts before the first picture, 444 of them under 5 KB (public page, 24 December 2026), and those of the zone in four steps
// one after the other, each a way to the server and back. What is always fetched together lies together now: what the page needs at once, what opens the city, and what lives in the zone.
// Whatever only some players need (a mission, one district's look) stays in files of its own, as Vite cuts them.
import { globSync } from 'node:fs';
import { resolve } from 'node:path';

type Info = { importedIds: readonly string[] } | null;
type Context = { getModuleInfo(id: string): Info };
/** in this order: a file belongs to the first that needs it */
export const JOINED: readonly { name: string; from: readonly string[] }[] = [
  { name: 'start', from: ['pages/one/page.ts'] },
  { name: 'city', from: ['src/zone/city/early.ts', 'src/zone/city/open.ts'] },
  { name: 'zone', from: ['src/zone/open/*.ts', 'src/districts/*/hooks.ts', 'src/districts/*/people.ts'] },
];
const bare = (id: string): string => id.replaceAll('\\', '/');

/** everything `roots` import, and what that imports, but nothing fetched only when it is needed (`import()`) */
export function needs(roots: readonly string[], info: (id: string) => Info, but: ReadonlySet<string> = new Set()): Set<string> {
  const all = new Set<string>(), todo = [...roots];
  for (let id = todo.pop(); id !== undefined; id = todo.pop()) { if (all.has(id) || but.has(id)) continue; const is = info(id); if (!is) continue; all.add(id); todo.push(...is.importedIds); }
  return all;
}

/** For `codeSplitting.groups`: one group each, the first with the highest rank. (The bundler takes along whatever a group's files import: of two with the same rank the larger one took the start's files) */
export function joinedCode(root: string): { name: (id: string, c: Context) => string | null; priority: number }[] {
  const files = (list: readonly string[]): string[] => list.flatMap((f) => (f.includes('*') ? globSync(f, { cwd: root }).sort() : [f])).map((f) => bare(resolve(root, f)));
  let of: Map<string, string> | null = null;
  const sorts = (c: Context): Map<string, string> => {
    const info = (id: string): Info => c.getModuleInfo(id), taken = new Set<string>(), is = new Map<string, string>();
    for (const { name, from } of JOINED) for (const id of needs(files(from), info, taken)) { taken.add(id); is.set(id, name); }
    return is;
  };
  return JOINED.map(({ name }, i) => ({ priority: JOINED.length - i, name: (id, c) => ((of ??= sorts(c)).get(bare(id)) === name ? name : null) }));
}
