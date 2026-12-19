// The quick way to find a point on the face's map, against the painter's own.
import { expect, it } from 'vitest';
import { makeBody } from '../../src/hero/body';
import { buildHead } from '../../src/hero/head';
import { resolveParams, TIERS } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';
import { LAYER_SMALL } from '../../src/look/kit';
import { quick } from '../../src/town/faces';
import { LAYER_SMALL as OURS } from '../../src/town/view';

it('what the mirror skips is the same layer here and in the look', () => expect(OURS).toBe(LAYER_SMALL));

it('every point of a street face lies where the painter has it, to a pixel or so', () => {
  for (const [sex, age, seed] of [[0, 28, 5], [1, 78, 211], [0, 66, 359], [1, 22, 433]]) {
    const p = resolveParams({ sex, age }, seed), m = buildHead(makeBody(buildRig(p, 0.02, false), p, TIERS.npcPhone.q), { normals: false }).marks, fast = quick(m), off: number[] = [];
    for (let x = -0.075; x <= 0.075; x += 0.0031) for (let y = -0.088; y <= 0.125; y += 0.0037) {
      // (past the face's edge a point has no place, and neither answer means anything)
      const a = m.uvOf(x, y), edge = [0.0025, -0.0025].some((d) => Math.abs(m.uvOf(x + d, y)[0] - a[0]) > 0.025 || Math.abs(m.uvOf(x, y + d)[0] - a[0]) > 0.025);
      if (edge) continue;
      const b = fast.uvOf(x, y); off.push(Math.hypot(a[0] - b[0], a[1] - b[1]) * TIERS.npc.faceTex);
    }
    expect(off.length).toBeGreaterThan(1500);
    off.sort((a, b) => a - b);
    expect(off[Math.floor(off.length * 0.5)], `half of them, ${seed}`).toBeLessThan(0.25);
    expect(off[Math.floor(off.length * 0.95)], `nearly all, ${seed}`).toBeLessThan(1.5);
  }
});
