import { expect, it } from 'vitest';
import { join } from 'node:path';
// @ts-expect-error A build tool written in plain JavaScript.
import { painters } from '../../tools/survey/painters.mjs';

it('reads overlay painters without assigning them ownership of the parts beneath the overlay', () => {
  const scan = painters(join(import.meta.dirname, '../..'));
  for (const name of ['district-stairs.ts', 'side-rails.ts']) {
    expect(scan.faults.filter((error: string) => error.includes(name))).toEqual([]);
    expect([...scan.kinds.values()].filter(file => file.endsWith(name))).toEqual([]);
  }
});
