// The shared type check (tools/types.mjs): what it said, told apart by whose files it is about.
import { expect, test } from 'vitest';
// @ts-expect-error a tool in plain JavaScript
import { faults, mine } from '../../tools/types.mjs';

const OUT = `src/kit/house.ts(3,5): error TS2322: Type 'a' is not assignable to type 'b'.
  Types of property 'x' are incompatible.
tests/kit/house.test.ts(1,1): error TS2304: Cannot find name 'y'.
src/one/m6.ts(9,9): error TS2554: Expected 1 arguments, but got 2.
`;

test('keeps each fault with the lines that belong to it', () => {
  expect(faults(OUT).map(([file, text]: [string, string]) => [file, text.split('\n').length])).toEqual([['src/kit/house.ts', 2], ['tests/kit/house.test.ts', 1], ['src/one/m6.ts', 1]]);
  expect(faults('')).toEqual([]);
});

test('gives everyone the faults of their files and folders, and names the others', () => {
  const all = faults(OUT);
  expect(mine(all, ['src/kit/house.ts', 'tests/kit/'])).toMatchObject({ own: [expect.stringContaining('house.ts(3,5)'), expect.stringContaining('house.test.ts')], others: ['src/one/m6.ts'] });
  expect(mine(all, ['src/on']).own).toEqual([]); expect(mine(all, []).own).toHaveLength(3); expect(mine(all, []).others).toEqual([]);
});
