import { expect, test } from 'vitest';
import { coveredBy } from '../../src/zone/city/blocks';
import { AT, TOWER } from '../../src/districts/white-wards/where';
import tower from '../../src/districts/white-wards/tower.json';

test('linen on an outside rail stays while sheets on the clinic stairs go to the district', () => {
  const sheet = { x: -19.54, y: 310.15, z: -114.53, hx: .75, hy: 2.65, hz: .10, paint: { as: 30 } };
  expect(coveredBy(sheet, [TOWER])).toBe(false);
  expect(coveredBy({ ...sheet, z: -137 }, [TOWER])).toBe(true);
  expect(coveredBy({ ...sheet, paint: { as: 16 } }, [TOWER])).toBe(true);
});

test('loading the clinic keeps only the rectangular outer wall panels, never the three archways', () => {
  let panels = 0, arches = 0;
  for (const a of tower.boxes as unknown as number[][]) {
    const [x, y, z, span, h, w, turn] = a;
    const b = {
      x: AT.x + x!, y: AT.y + y!, z: AT.z + z!, hx: span!/2, hy: h!/2, hz: w!/2, yaw: turn! * Math.PI / 180,
    };
    // A split arch has no home on it. The city's numbered back walls are surface 80.
    const panel = { ...b, paint: a.length === 7 ? { as: 80 } : undefined };
    const covered = coveredBy(panel, [TOWER]);
    const ring = Math.hypot(x!, z!) > 28 && Math.abs(span! - 7.92) < .05;
    if (ring && a.length === 7) {
      expect(covered, JSON.stringify(a)).toBe(false);
      expect(coveredBy(panel, [TOWER, { min: TOWER.min, max: TOWER.max }])).toBe(true);
      panels++;
    } else {
      if (ring) arches++;
      expect(covered, JSON.stringify(a)).toBe(true);
    }
  }
  expect(panels).toBeGreaterThan(180);
  expect(arches).toBe(3);
});
