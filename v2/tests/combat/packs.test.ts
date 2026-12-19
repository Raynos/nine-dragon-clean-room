// A pack of the hero's own level, played by an ordinary hand.
import { expect, it } from 'vitest';
import { fight, PACKS } from './packs';

it('an ordinary player wins a pack of their level, and is hurt doing it', async () => {
  const rows: string[] = [];
  let wins = 0, all = 0, hurt = 0;
  for (const [name, lv, kinds] of PACKS) {
    const runs = [];
    for (let s = 1; s <= 6; s++) runs.push(await fight(kinds, lv, lv, s));
    const won = runs.filter((x) => x.won);
    wins += won.length; all += runs.length; hurt += runs.filter((x) => x.left < 1).length;
    expect(won.length, name).toBeGreaterThanOrEqual(4);
    rows.push(`${name.padEnd(32)} ${won.length}/6 won, ${(won.reduce((s, x) => s + x.t, 0) / won.length).toFixed(0)} s, health left ${won.map((x) => `${Math.round(x.left * 100)}%`).join(' ')}`);
  }
  console.info(`at level\n${rows.join('\n')}`);
  expect(wins / all).toBeGreaterThan(0.8);
  expect(hurt / all).toBeGreaterThan(0.6);
}, 120_000);
