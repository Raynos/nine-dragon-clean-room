// What the look kit is handed for each cell.
import { describe, expect, it } from 'vitest';
import { PLAN } from '../../src/city/plan';
import { cellOf } from '../../src/core/space';
import { STOREY } from '../../src/world/columns';
import { City } from '../../src/world/generate';

describe('the dressing of a cell', () => {
  const city = new City(PLAN), id = cellOf(58, 270, -4), d = city.dress(id), c = city.kit.columns;
  const point = (w: (typeof d.walls)[number], u: number, v: number, out: number): [number, number, number] =>
    [w.x + Math.cos(w.yaw) * u + Math.sin(w.yaw) * out, w.y + v, w.z - Math.sin(w.yaw) * u + Math.cos(w.yaw) * out];

  it('is the same from any run, in any order', () => {
    const other = new City(PLAN);
    other.dress(cellOf(0, 100, 0));
    expect(other.dress(id)).toEqual(d);
  });
  it('gives walls that are solid behind and open in front, and slots that keep to the air', () => {
    expect(d.walls.length).toBeGreaterThan(20);
    for (const w of d.walls) {
      for (let u = 1; u < w.width; u += 2) for (let v = STOREY / 2; v < w.height; v += STOREY) {
        expect(c.clear(...point(w, u, v, -0.5)), `${w.id} behind`).toBe(false);
        const [x, y, z] = point(w, u, v, 0.5);
        expect(c.openAt(Math.floor((x + 256) / 2), Math.floor((z + 256) / 2), Math.floor(y / STOREY)), `${w.id} before`).toBe(true);
      }
      for (const s of w.slots) {
        expect(s.u + s.width).toBeLessThanOrEqual(w.width + 1e-6);
        expect(s.v + s.height).toBeLessThanOrEqual(w.height + 1e-6);
        expect(c.clear(...point(w, s.u + 1, s.v + STOREY / 2, s.depth)), `${w.id} slot`).toBe(true);
      }
    }
    expect(d.walls.some((w) => w.shops)).toBe(true);
    expect(d.walls.reduce((n, w) => n + w.slots.length, 0)).toBeGreaterThan(5);
  });
  it('names the openings over the square', () => {
    const ids = d.openings.map((o) => o.id);
    expect(ids).toContain('square-gap');
    expect(ids).toContain('throat');
  });
});
