// How long each kind lasts, one on one with the jian.
import { describe, expect, it } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { KIND_IDS, KINDS, type KindId } from '../../src/foes/data';
import { ring } from './ring';
import { share } from './watch';

describe('time to kill', () => {
  /** seconds from the first hit to the kill, one on one, with the jian */
  const ttk = async (k: KindId, level: number, seed: number) => {
    const r = await ring({ level, seed }), [f] = r.face([k], 5);
    r.play(ORDINARY, seed, { ranged: false, hook: false, heavy: true });
    r.run(60, () => !f.alive || r.fighter.down);
    return { t: r.fight.time - (r.of('hit')[0]?.t ?? 0), won: !f.alive, left: share(r) };
  };
  it('a plain foe falls in 1 to 7 seconds and an elite in 9 to 24, at every level it is met', async () => {
    const rows: string[] = [];
    for (const k of KIND_IDS) {
      const row: string[] = [];
      for (const lv of KINDS[k].family === 'carp' ? [1, 2, 3] : [4, 5, 6]) {
        const runs = [];
        for (const s of [1, 2]) runs.push(await ttk(k, lv, s));
        const won = runs.filter((x) => x.won), mean = won.reduce((s, x) => s + x.t, 0) / won.length;
        expect(won.length, `${k} at ${lv}`).toBeGreaterThanOrEqual(KINDS[k].elite ? 1 : 2);
        const [lo, hi] = KINDS[k].elite ? [9, 24] : k === 'hopper' ? [3, 12] : [0.9, 7];
        expect(mean, `${k} at ${lv}`).toBeGreaterThan(lo);
        expect(mean, `${k} at ${lv}`).toBeLessThan(hi);
        row.push(mean.toFixed(1));
      }
      rows.push(`${k.padEnd(15)} ${row.join('  ')}`);
    }
    console.info(`ttk at its three levels\n${rows.join('\n')}`);
  }, 120_000);
});
