// The tower kit on houses of its own: it hangs nothing in the air or in the way, and packs its boxes without moving them.
import { describe, expect, it } from 'vitest';
import { clothe, loose, type P3, type Piece } from '../../src/look/towers/clothe';
import { pack, packedSize } from '../../src/look/towers/mesh';

const line: P3[] = [-24, -12, 0, 12, 24].map((z) => [0, 0, z]), how = { near: 45, reach: 190, clear: 5 };
const house: Piece = { x: 20, y: 0, z: 0, hx: 6, hy: 30, hz: 8 }, turned: Piece = { x: -24, y: -8, z: 14, hx: 7, hy: 24, hz: 6, yaw: 0.4 };

describe('the tower kit', () => {
  it('hangs nothing in the air', () => {
    const on = (x: number): Piece => ({ x, y: 0, z: 0, hx: 0.5, hy: 1, hz: 1, added: true }), wall: Piece = { x: 0, y: 0, z: 0, hx: 5, hy: 9, hz: 5 };
    expect(loose([wall, on(5.6), on(6.8), on(9)]).map((b) => b.x)).toEqual([9]);
    const more = clothe([house, turned], line, how); expect(more.length).toBeGreaterThan(80); expect(loose([house, turned, ...more])).toEqual([]);
  });
  it('hangs nothing on a wall that nobody can see', () => {
    const far: Piece = { ...house, x: 40 }, more = clothe([far], line, how); expect(more.length).toBeGreaterThan(40); expect(more.filter((b) => b.y < 25 && b.x > 47)).toEqual([]);
    expect(clothe([far, { x: 20, y: 0, z: 0, hx: 2, hy: 60, hz: 60, kind: 0 }], line, how)).toEqual([]);
  });
  it('packs every box where it stood', () => {
    const all = [house, turned, ...clothe([house, turned], line, how)], packs = pack(all, line), flat = all.filter((b) => !b.round); expect(packs.reduce((n, p) => n + p.n, 0)).toBe(all.length);
    const p = packs.find((q) => !q.round)!; expect(p.n).toBe(flat.length); expect(p.bytes.byteLength).toBe(packedSize(p.n));
    const at = new Int16Array(p.bytes, 0, p.n * 4), size = new Uint16Array(p.bytes, p.n * 8, p.n * 4);
    // (to within a centimetre)
    for (let i = 0; i < p.n; i++) { const [x, y, z] = [0, 1, 2].map((k) => at[i * 4 + k] / 32767 * p.span), [hx, hy, hz] = [0, 1, 2].map((k) => size[i * 4 + k] / 65535 * p.wide); expect(flat.some((b) => Math.abs(b.x - x) + Math.abs(b.y - y) + Math.abs(b.z - z) < 0.01 && Math.abs(b.hx - hx) + Math.abs(b.hy - hy) + Math.abs(b.hz - hz) < 0.01), `${x} ${y} ${z}`).toBe(true); }
  });
});
