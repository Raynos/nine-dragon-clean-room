import { describe, expect, it } from 'vitest';
import { skyline } from '../../src/look/street/m4-city';

describe('the city behind mission 4', () => {
  it('has its towers clear of the street and of the roof', () => { const all = skyline(); expect(all.length).toBeGreaterThan(300); for (const q of all) { const c = Math.abs(Math.cos(q.yaw ?? 0)), s = Math.abs(Math.sin(q.yaw ?? 0)), x = q.hx * c + q.hz * s, r = q.hx * s + q.hz * c; if (Math.abs(q.x) - x < 13.4) expect(q.z + r < -26 || q.z - r > 148, `${q.x.toFixed(0)} ${q.z.toFixed(0)}`).toBe(true); } });
});
