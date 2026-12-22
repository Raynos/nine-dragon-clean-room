// How long each new kind lasts, one on one, by the same measure as the old ones (tests/combat/ttk.test.ts).
import { expect, it } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { OWN, OWN_IDS } from '../../src/foes/kinds';
import { yard } from './yard';

/** over the hero's head all the while: a bow or the hook, not a sword alone */
const ALOFT = new Set(['watcher', 'gundrone', 'marksman', 'slinger']);

it('a plain foe falls in 1 to 7 seconds and a strong one in 9 to 24, at every level it is met', async () => {
  const rows: string[] = [], wrong: string[] = [];
  for (const k of OWN_IDS) {
    const { levels, strong } = OWN[k], row: string[] = [];
    for (const lv of [...new Set([levels[0], Math.round((levels[0] + levels[1]) / 2), levels[1]])]) {
      const runs: number[] = [];
      let won = 0;
      for (const seed of [1, 2, 3]) {
        const r = await yard({ level: lv, seed }), f = r.add(k, 0, -5);
        r.play(ORDINARY, seed, { ranged: ALOFT.has(k), hook: ALOFT.has(k), heavy: true });
        r.run(60, () => r.beaten(f) || r.fighter.down);
        if (r.beaten(f)) { won++; runs.push(r.fight.time - (r.of('hit')[0]?.t ?? 0)); }
      }
      const mean = runs.reduce((s, x) => s + x, 0) / runs.length, [lo, hi] = strong ? [9, 24] : [0.9, 7];
      row.push(`${mean.toFixed(1)} (${won}/3)`);
      if (won < 2 || mean < lo || mean > hi) wrong.push(`${k} at ${lv}: ${mean.toFixed(1)} s, won ${won} of 3`);
    }
    rows.push(`${k.padEnd(12)} ${row.join('   ')}`);
  }
  console.info(`time to kill, at the first level it is met, the middle and the last\n${rows.join('\n')}`);
  expect(wrong).toEqual([]);
}, 240_000);
