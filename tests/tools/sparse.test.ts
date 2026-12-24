import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, it } from 'vitest';

// 23 December: a tool of the check before publishing began to use a file its job doesn't fetch, and every publish failed
it('fetches, in the publish jobs that take only some files, all that their tools use', () => {
  const yml = readFileSync('.github/workflows/pages.yml', 'utf8'), lacks: string[] = [];
  const blocks = [...yml.matchAll(/sparse-checkout: (?:\|\n((?: {12}\S+\n)+)|(\S+)\n)/g)].map((m) => (m[1] ?? m[2]!).trim().split(/\s+/));
  for (const has of blocks) {
    const seen = new Set<string>(), look = (file: string): void => {
      if (seen.has(file)) return; seen.add(file); if (!has.some((h) => file === h || file.startsWith(`${h}/`))) lacks.push(file);
      for (const [, to] of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?'(\.[^']+)'/g)) look(join(dirname(file), to!));
    };
    for (const file of has) if (file.endsWith('.mjs')) look(file);
  }
  expect(blocks.length).toBe(3); expect(lacks).toEqual([]);
});
