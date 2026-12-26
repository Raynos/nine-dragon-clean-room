// The tents (src/things/stall.ts, booth): their cloths, and the side that is rolled up
import { expect, it } from 'vitest';
import { booth, tentDye } from '../../src/things/stall';

/** those on the square under the stair, and where they stand (163473 among them is blue, and stays so) */
const SQUARE = [[163407, 5.3, -21.4], [163413, 5.4, -17.4], [163415, 12.6, -18.8], [163429, 15.4, -12], [163443, 14.1, -15.3], [163459, 16.1, -12.9], [163461, 10.4, -20.2], [163475, 9.2, -12.7]] as const;
it('has no two tents of one cloth side by side on the square', () => { for (const [a, x, z] of SQUARE) for (const [b, u, w] of SQUARE) if (a < b && Math.hypot(x - u, z - w) < 6 && Math.hypot(x - u, z - w) > 1.8) expect(tentDye(a, 0xb43636), `${a} and ${b}`).not.toBe(tentDye(b, 0xb43636)); expect(new Set(SQUARE.map(([no]) => tentDye(no, 0xb43636))).size).toBeGreaterThan(4); });
it('leaves every other tent its own cloth', () => { for (const c of [0xab3f36, 0x51757e, 0xab7e3f, 0x5a7563, 0x6c6c75, 0x516c7e]) expect(tentDye(163407, c)).toBe(c); });
it('stays inside its own outline, open side and all', () => {
  for (const level of [0, 1, 2] as const) { const { cloth, goods, frame } = booth(3.2, 2.6, 2.4, 4, level, 'fish'); for (const s of [goods, frame]) { if (!s?.triangles) continue; const p = s.build().getAttribute('position'); for (let i = 0; i < p.count; i++) { expect(Math.abs(p.getX(i))).toBeLessThan(1.95); expect(p.getY(i)).toBeGreaterThan(-1.36); } } const p = cloth!.build().getAttribute('position'); for (let i = 0; i < p.count; i++) { expect(p.getX(i)).toBeGreaterThan(-2); expect(p.getY(i)).toBeGreaterThan(-1.36); } }
});
