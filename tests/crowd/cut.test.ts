import { describe, expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three/webgpu';
import { make, MOST, ROSTER, wanted } from '../../src/crowd/cut';
import { Things } from '../../src/crowd/things';
import { CLIPS, START } from '../../src/town/clips';
import { faceSize } from '../../src/town/tailor';

describe('a resident in one piece', async () => {
  // (one of each look: the first seven)
  const all = await Promise.all(ROSTER.slice(0, 7).map((_, n) => make(wanted(n))));
  it('has a place for 24 people, and keeps each inside its share of the budget', () => {
    expect(ROSTER.length).toBe(24);
    for (const c of all) {
      console.log(c.key, c.body.idx.length / 3, c.body.far.length / 3, c.body.mat.length, c.figure!.tris, Math.round(c.ms));
      expect(c.body.idx.length / 3).toBeLessThanOrEqual(MOST.near);
      expect(c.body.far.length / 3).toBeLessThanOrEqual(MOST.far);
      expect(c.body.small.length / 3).toBeLessThanOrEqual(MOST.small);
      expect(c.figure!.tris).toBeLessThanOrEqual(1100);
      expect(c.figure!.tris).toBeGreaterThan(600);
    }
  });
  it('hangs every vertex on bones, with whole weights and a direction', () => {
    for (const { key, body } of all) for (let i = 0; i < body.mat.length; i++) {
      const w = [0, 1, 2, 3].reduce((n, k) => n + body.weights[i * 4 + k], 0), n = Math.hypot(body.nrm[i * 3], body.nrm[i * 3 + 1], body.nrm[i * 3 + 2]);
      if (Math.abs(w - 1) > 0.01 || Math.abs(n - 1) > 0.02) throw new Error(`${key}: vertex ${i} of ${body.mat.length}, material ${body.mat[i]}: weights ${w}, direction ${n}`);
    }
  });
  it('holds an umbrella by its stick, seen from afar, in every step', () => {
    const things = new Things(), at = new Vector3(), up = new Vector3();
    things.add = (_t, p, q) => { at.copy(p); up.set(0, 1, 0).applyQuaternion(q as Quaternion); };
    for (const { key, figure } of all) {
      const { parts, pic, wide, tall } = figure!, pos = parts.position, bone = parts.aBone, n = pos.length / 3, right = Math.min(...Array.from({ length: n }, (_, v) => pos[v * 3]));
      const hand = Array.from({ length: n }, (_, v) => v).filter((v) => pos[v * 3] < right + 0.09);
      things.held('umbrella', null, 0, 0, 0, 0, tall, [0, 0, 0]);
      for (const clip of ['shade', 'shaded'] as const) for (let f = START[clip]; f < START[clip] + CLIPS[clip].n; f++) {
        const mid = [0, 0, 0];
        for (const v of hand) for (const [b, w] of [[bone[v * 3], bone[v * 3 + 2]], [bone[v * 3 + 1], 1 - bone[v * 3 + 2]]]) for (let r = 0; r < 3; r++) { const o = (f * wide + b * 3 + r) * 4; mid[r] += (w * (pic[o] * pos[v * 3] + pic[o + 1] * pos[v * 3 + 1] + pic[o + 2] * pos[v * 3 + 2] + pic[o + 3])) / hand.length; }
        const off = new Vector3(...mid).sub(at); off.addScaledVector(up, -off.dot(up));
        expect(off.length(), `${key}, ${clip} ${f}`).toBeLessThan(0.05);
      }
    }
  });
});

it('paints a face as large as it is asked for, and never larger than its kind of body has', () => {
  const { tier } = wanted(0), whole = faceSize({ tier }); expect(whole).toBeGreaterThan(256); expect(faceSize({ tier, face: 256 })).toBe(256); expect(faceSize({ tier, face: 4096 })).toBe(whole); expect(faceSize({ tier, covered: true, face: 128 })).toBe(128);
});
