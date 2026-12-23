// The five windows that are Fok's: near his mark, not two beside each other, and the same ones every time.
import { describe, expect, it } from 'vitest';
import { FOK } from '../../src/foes/bosses/fok';
import type { Windows } from '../../src/life/windows';
import { five } from '../../src/zone/open/fok';

const files = import.meta.glob<Windows>('../../src/districts/*/windows.ts', { import: 'windows', eager: true });
describe("Fok's windows", () => {
  it('are five wherever a street has enough of them', () => {
    for (const [path, { all }] of Object.entries(files)) for (const mark of all.length < 20 ? [] : all.slice(10, 20)) {
      const own = five(all, mark.at); expect(own.length, path).toBe(FOK.windows); expect(five([...all].reverse(), mark.at).map((w) => w.id).sort()).toEqual(own.map((w) => w.id).sort());
      for (const a of own) for (const b of own) if (a !== b) expect(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z)).toBeGreaterThan(1.7); for (const w of own) expect(Math.hypot(w.at.x - mark.at.x, w.at.z - mark.at.z), path).toBeLessThan(11);
    }
  });
});
