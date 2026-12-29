import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
// @ts-expect-error a plain script without types
import { BEFORE, PLAN, mayStart, needed, rows } from '../../tools/ship/plan.mjs';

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

test('the new plan goes first, the one before answers for names it lacks, and a name of both means the new row only since the new plan', () => {
  const now = '| Row | Work | Needs | State |\n|---|---|---|---|\n| Z4 | Streets | – | Open |\n| Z5 | Square | Z4 | Open |\n| O1 | First street | – | Built |\n| O2 | Door | O1 | Open |';
  const old = `ccccccc Bring the new plan (plan)\n${log}`, later = `ddddddd Lay the streets (Z4)\n${old}`;
  const both = (id: string, goOn = false, all = old) => { const { yes, says } = mayStart(id, now, all, goOn, { plan, since: 'ccccccc' }); return { yes, says: says.join('\n') }; };
  expect(both('Z5', true)).toMatchObject({ yes: false, says: expect.stringContaining('Z4: marked Open, and nothing has landed') });      // aaaaaaa was the old Z4
  expect(both('Z5', true, later)).toMatchObject({ yes: true, says: expect.stringContaining('Z4: landed in ddddddd') });
  expect(both('Z8', true, later)).toMatchObject({ yes: true, says: expect.stringContaining('Z4: landed in aaaaaaa') });
  expect(both('Z9')).toMatchObject({ yes: true, says: expect.stringContaining('a row of the plan before') });
  expect(both('Q1').yes).toBe(false);
  expect(both('O2')).toMatchObject({ yes: false, says: expect.stringContaining('built, but not proven live') });
  expect(both('O2', true).yes).toBe(true);
});

test('the real plans can be read: every Needs cell of an open row names real rows', () => {
  const fresh = rows(readFileSync(resolve(import.meta.dirname, '../..', PLAN), 'utf8'));
  expect(fresh.size).toBeGreaterThan(60);
  expect([...fresh.values()].flatMap(({ id, needs }: any) => needed(needs, fresh).unclear.map((text: string) => `${id}: ${text}`))).toEqual([]);
  const real = rows(readFileSync(resolve(import.meta.dirname, '../..', BEFORE), 'utf8'));
  expect(real.size).toBeGreaterThan(280);
  expect(needed('B7', real).ids).toEqual(['B7a', 'B7b', 'B7c', 'B7d']);
  const unclear = [...real.values()].filter(({ state }: any) => state === 'Open').flatMap(({ id, needs }: any) => needed(needs, real).unclear.map((text: string) => `${id}: ${text}`));
  expect(unclear).toEqual([]);
});

test('the remake uses its own names, timeline and em dashes', () => {
  const path = 'docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3-remake-PLAN.md';
  const book = readFileSync(resolve(import.meta.dirname, '../..', path), 'utf8');
  const table = rows(book);
  expect([...table.keys()]).toEqual(Array.from({length: 17}, (_,i) => 'V' + String(i + 1).padStart(2,'0')));
  expect([...table.values()].flatMap(({ needs }: any) => needed(needs, table).unclear)).toEqual([]);
  const stub = '| Row | Work | Needs | State |\n|---|---|---|---|\n| V01 | Baseline | — | Open |\n| V06 | Save | V01 | Open |';
  const older = { plan, since: 'aaaaaaa' };
  expect(mayStart('V01', stub, log, false, older).yes).toBe(true);
  expect(mayStart('V06', stub, log + '\nccccccc Start an earlier project (V01)', true, older).yes).toBe(false);
  expect(mayStart('V06', stub, 'fffffff Complete the audit (V01)\n' + log, true, older).yes).toBe(true);
});
