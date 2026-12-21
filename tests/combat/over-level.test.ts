// The same packs six levels up: a wall, not a puzzle.
import { expect, it } from 'vitest';
import { fight, PACKS } from './packs';

it('the same player loses the same packs six levels up', async () => {
  let wins = 0, all = 0;
  const rows: string[] = [];
  for (const [name, lv, kinds] of PACKS) {
    let w = 0;
    for (let s = 1; s <= 6; s++) { if ((await fight(kinds, lv, lv + 6, s)).won) w++; all++; }
    wins += w;
    rows.push(`${name.padEnd(32)} ${w}/6 won`);
  }
  console.info(`six levels over\n${rows.join('\n')}`);
  expect(wins / all).toBeLessThan(0.15);
}, 120_000);
