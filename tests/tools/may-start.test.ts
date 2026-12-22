import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
// @ts-expect-error a plain script without types
import { PLAN, mayStart, needed, rows } from '../../tools/ship/plan.mjs';

const plan = `| Row | Work | Needs | Look | State |
|-----|------|-------|------|-------|
| B7a | Grey 1 | – | – | Waits |
| B7b | Grey 2 | – | – | Waits |
| Z4 | Foes | – | 10 | Open |
| Z5 | Stair street | Z4, B7 | 10 | Waits |
| Z6 | Shares | – | – | Done |
| Z8 | Machines | Z4 | 16 | Open |
| Z9 | Food | Z6 | – | Open |
| Z11 | Sky | Z4–Z6 | – | Open |
| Z12 | All | everything | – | Open |

| Row | Something else |
|-----|----------------|
| Z4 | not a plan row |`;
const log = 'aaaaaaa Give the foes a way of fighting (Z4)\nbbbbbbb Say who does what (plan)';
const ask = (id: string, goOn = false) => { const { yes, says } = mayStart(id, plan, log, goOn); return { yes, says: says.join('\n') }; };

test('a row that waits, is over or is unknown may not start, whatever the lead says', () => {
  expect(ask('Z5', true)).toMatchObject({ yes: false, says: expect.stringContaining('marked Waits') });
  expect(ask('Z6', true)).toMatchObject({ yes: false, says: expect.stringContaining('marked Done') });
  expect(ask('Q1', true)).toMatchObject({ yes: false, says: expect.stringContaining('not a row') });
});

test('needs are met when Done, or when landed and the lead says to go on, and it says which', () => {
  expect(ask('Z4').yes).toBe(true);
  expect(ask('Z9')).toMatchObject({ yes: true, says: expect.stringContaining('Z6: Done') });
  expect(ask('Z8')).toMatchObject({ yes: false, says: expect.stringContaining('Z4: landed in aaaaaaa, but not passed') });
  expect(ask('Z8', true)).toMatchObject({ yes: true, says: expect.stringContaining('Z4: landed in aaaaaaa, not passed yet') });
  // Z5 lies between Z4 and Z6, and nothing of it has landed.
  expect(ask('Z11', true)).toMatchObject({ yes: false, says: expect.stringContaining('Z5: marked Waits, and nothing has landed') });
  expect(ask('Z12', true)).toMatchObject({ yes: false, says: expect.stringContaining('cannot be read') });
});

test('the real plan can be read: every Needs cell of an open row names real rows', () => {
  const real = rows(readFileSync(resolve(import.meta.dirname, '../..', PLAN), 'utf8'));
  expect(real.size).toBeGreaterThan(280);
  expect(needed('B7', real).ids).toEqual(['B7a', 'B7b', 'B7c', 'B7d']);
  const unclear = [...real.values()].filter(({ state }: any) => state === 'Open').flatMap(({ id, needs }: any) => needed(needs, real).unclear.map((text: string) => `${id}: ${text}`));
  expect(unclear).toEqual([]);
});
