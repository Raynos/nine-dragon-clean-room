import { describe, expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { LOOKS, LOOK_IDS } from '../../src/town/looks';
import { cut } from '../../src/town/clothes';

describe('Street portraits', () => {
  it.each(LOOK_IDS)('keeps %s eye proportions through mobile, desktop and close detail', id => {
    const spec = LOOKS[id];
    const { age, sex, seed } = spec, outfit = cut(seed, age, spec);
    const widths: number[] = [];
    for (const tier of ['npcPhone', 'npc', 'hero'] as const) {
      const actor = create({ age, sex }, seed, tier, { outfit, oneBody: true });
      const { lidUp, lidLow, lidClose, ey, ez } = actor.marks!;
      const i = Math.floor(lidUp.length / 2), [, y, z] = lidUp[i];
      const w = lidUp[lidUp.length - 1][0] - lidUp[0][0];
      widths.push(w);
      expect(lidUp.length).toBeGreaterThanOrEqual(5);
      expect(w).toBeGreaterThan(0.024);
      expect(w).toBeLessThan(0.034);
      expect(y - lidLow[i][1]).toBeGreaterThan(0.008);
      // Rotate the central upper lid about the same pivot the rig uses.
      const blink = ey + (y - ey) * Math.cos(lidClose) - (z - ez) * Math.sin(lidClose);
      expect(blink).toBeLessThan(lidLow[i][1]);
      expect(blink).toBeGreaterThan(lidLow[i][1] - 0.003);
    }
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(0.001);
  });
});
