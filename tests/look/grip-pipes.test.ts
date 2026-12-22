import { expect, it } from 'vitest';
import { gripPipes } from '../../src/look/kit/climb-wall';
import { Shape } from '../../src/look/parts/shape';

it('the pipes he climbs are drawn whole, also where a wall begins below zero', () => {
  for (const [y0, y1] of [[0, 4], [-3.4, 2.1], [-9.7, -4.2]] as const) {
    const s = new Shape(); gripPipes(s, { id: 'end', x: 0, z: 0, half: 0.34, y0, y1 } as Parameters<typeof gripPipes>[1]);
    const at = s.build().getAttribute('position').array as Float32Array; expect(at.length).toBeGreaterThan(0); expect(at.findIndex(Number.isNaN)).toBe(-1);
  }
});
