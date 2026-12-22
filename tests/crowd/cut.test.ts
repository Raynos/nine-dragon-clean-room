import { describe, expect, it } from 'vitest';
import { make, MOST, ROSTER, wanted } from '../../src/crowd/cut';

describe('a resident in one piece', async () => {
  // (one of each look: the first seven)
  const all = await Promise.all(ROSTER.slice(0, 7).map((_, n) => make(wanted(n))));
  it('has a place for 24 people, and keeps each inside its share of the budget', () => {
    expect(ROSTER.length).toBe(24);
    for (const c of all) {
      console.log(c.key, c.body.idx.length / 3, c.body.far.length / 3, c.body.mat.length, c.figure!.tris, Math.round(c.ms));
      expect(c.body.idx.length / 3).toBeLessThanOrEqual(MOST.near);
      expect(c.body.far.length / 3).toBeLessThanOrEqual(MOST.far);
      expect(c.figure!.tris).toBeLessThanOrEqual(MOST.figure);
      expect(c.figure!.tris).toBeGreaterThan(MOST.figure * 0.7);
    }
  });
  it('hangs every vertex on bones, with whole weights and a direction', () => {
    for (const { key, body } of all) for (let i = 0; i < body.mat.length; i++) {
      const w = [0, 1, 2, 3].reduce((n, k) => n + body.weights[i * 4 + k], 0), n = Math.hypot(body.nrm[i * 3], body.nrm[i * 3 + 1], body.nrm[i * 3 + 2]);
      if (Math.abs(w - 1) > 0.01 || Math.abs(n - 1) > 0.02) throw new Error(`${key}: vertex ${i} of ${body.mat.length}, material ${body.mat[i]}: weights ${w}, direction ${n}`);
    }
  });
});
