import { expect, it } from 'vitest';
import { mandarin } from '../../src/crowd/produce';
import { Things } from '../../src/crowd/things';

it('keeps the pores attached to the turning peel without a separate material or extra attributes', () => {
  const tray = new Things(), [fruit] = mandarin();
  const uv = fruit.toNonIndexed().attributes.uv;
  let samples = 0;
  for (const m of tray.meshes) {
    expect(m.material).toBe(tray.material);
    const how = m.geometry.attributes.aHow;
    expect(how.itemSize).toBe(2);
    let lowest = 1;
    for (let i = 0; i < how.count; i++) {
      if (m.name === 'mandarin' && i < uv.count) {
        expect(how.getX(i)).toBeCloseTo(-1 - uv.getX(i), 5);
        expect(how.getY(i)).toBe(uv.getY(i));
        samples++;
      } else lowest = Math.min(lowest, how.getX(i));
    }
    expect(lowest).toBeGreaterThan(0);
  }
  expect(samples).toBe(uv.count);
});
