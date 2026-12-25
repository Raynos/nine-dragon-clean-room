import { expect, it } from 'vitest';
import rows from '../../src/moving/878defec.json';
import { builds, PIECE } from '../../src/moving/forms';
import { movers, TOLD, WAITS, yields } from '../../src/moving/movers';
import type { Rows } from '../../src/moving/rows';
import now from '../../pages/city/now.json';

const laid = rows as Rows;
it('is laid out for the city that is out', () => { expect(laid.city).toBe(now.city); });
it('has forms that are whole pieces, and none too heavy', () => { const { points, kits } = builds(); expect(points.length % (PIECE * 36)).toBe(0); expect(points.every((v) => Number.isFinite(v))).toBe(true); for (const [name, k] of Object.entries(kits)) { expect(k.near.many * PIECE, name).toBeLessThan(2000); expect(k.far.many, name).toBeLessThanOrEqual(k.near.many); } });
it('nothing jumps from one picture to the next, and all of it stays in the cube', () => {
  const a = new Float32Array(TOLD), b = new Float32Array(TOLD), air = { wind: 2, power: 1 }; for (const m of movers(laid, false)) for (let k = 0; k < 40; k++) { const t = 1000 + k * 7.31 + WAITS; m.put(t, a, air); m.put(t + 1 / 60, b, air); expect(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!), m.name).toBeLessThan(.6); for (const i of [0, 2]) expect(Math.abs(a[i]!)).toBeLessThan(250); expect(a[1]).toBeGreaterThan(0); expect(a[1]).toBeLessThan(500); expect(Math.hypot(a[0]! - m.at[0], a[1]! - m.at[1], a[2]! - m.at[2])).toBeLessThan(m.round + m.wide + 4); }
});
it('what flies gives way to him', () => { const p = new Float32Array(TOLD); for (const d of [0, .3, 2, 4.9]) { p.set([10, 20, 30 + d]); yields(p, { x: 10, y: 20, z: 30 }, 5); expect(Math.hypot(p[0]! - 10, p[1]! - 20, p[2]! - 30)).toBeGreaterThanOrEqual(2.49); } });
