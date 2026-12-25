// The lamps over the landings of the main tower's stairs (src/zone/city/stair-lamps.ts, stair-bodies.ts).
import { expect, it } from 'vitest';
import { lightAt, stairLamps } from '../../src/zone/city/stair-lamps';
import { formAt } from '../../src/zone/city/stair-bodies';

const plate = (id: string, c: [number, number, number], size: [number, number, number], yaw: number) => ({ id, shape: 'box' as const, c, size, yaw });
const LANDING = plate('7', [-20.3, 129.8, 26.3], [1.5, .4, 2.6], 45), FLOOR = plate('8', [-20.3, 129.8, 26.3], [9, .4, 9], 0), AWAY = plate('9', [120, 129.8, 26.3], [1.5, .4, 2.6], 45);
it('hangs one over each landing of the main tower, and over nothing else', () => {
  const [l, ...more] = stairLamps([FLOOR, LANDING, AWAY]); expect(more).toHaveLength(0); const { at, power } = lightAt(l!); expect(at[1]).toBeCloseTo(130 + 2.32); expect(Math.hypot(at[0] + 20.3, at[2] - 26.3)).toBeLessThan(1); expect(power).toBeGreaterThan(0);
});
it('hangs none in a dressed district, which has its own', () => { expect(stairLamps([LANDING], [{ min: { x: -40, y: 100, z: 0 }, max: { x: 0, y: 140, z: 40 } }])).toHaveLength(0); });
it('is whole near by, little far off, gone beyond, and does not flicker between two forms', () => { const o = { fine: [18, 21], less: [150, 160] } as const; expect([formAt(0, 5, o), formAt(2, 20, o), formAt(1, 20, o), formAt(1, 155, o), formAt(0, 155, o)]).toEqual([2, 2, 1, 1, 0]); });
