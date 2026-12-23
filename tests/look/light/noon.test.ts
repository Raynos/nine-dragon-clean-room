// Noon in a street of the upper city (row L8): how bright the shade is against the sun, and which lamps burn by day.
import { describe, expect, it } from 'vitest';
import { Baker, type Block } from '../../../src/look/light/bake';
import { Boxes, upright } from '../../../src/look/light/boxes';
import { burning, filmAt, shadeAt, hourAt, lift, sunOf, type Hour } from '../../../src/look/light/hours';
import { WEATHER, under } from '../../../src/look/light/storm';

const COARSE: Block = { cell: 5.4, nx: 40, ny: 24, nz: 40 }, FINE: Block = { cell: 1.5, nx: 40, ny: 24, nz: 40 };
/** a street 10 m wide along z between houses 16 m high, open above; the sun comes across it from +x */
const street = [{ x: -15, y: 8, z: 0, hx: 10, hy: 8, hz: 90 }, { x: 15, y: 8, z: 0, hx: 10, hy: 8, hz: 90 }, { x: 0, y: -2, z: 0, hx: 90, hy: 2, hz: 90 }];
const grey = (c: ArrayLike<number>, i = 0): number => c[i] * 0.3 + c[i + 1] * 0.55 + c[i + 2] * 0.15;
function shade(h: Hour): { sun: number; paving: number; wall: number; blue: number } {
  const boxes = new Boxes(upright(street)), round = new Map(), far = new Baker(COARSE, boxes, round), b = new Baker(FINE, boxes, round, far), sun = { ...sunOf({ ...h, bearing: 90 }) }, none = new Float32Array(0), on = new Float32Array(256).fill(1);
  far.bake([-20, -4, -20], none, on, sun); b.bake([-20, -2, -20], none, on, sun);
  const light = (x: number, y: number, n: readonly [number, number, number]): number[] => { const up = n[1] * 0.5 + 0.5, m = (b as unknown as { way: Float32Array }).way; const v = ((20 * FINE.ny) + Math.floor(y / 1.5) + 2) * FINE.nx + Math.floor(x / 1.5) + 20; const half = Math.max(0, 1 + (2 * (n[0] * m[v * 4] + n[1] * m[v * 4 + 1] + n[2] * m[v * 4 + 2])) / m[v * 4 + 3]); return [0, 1, 2].map((c) => b.back[v * 3 + c] * (h.thrown + h.round[c] * half) / lift(h) + (h.sky[c] * up + h.ground[c] * (1 - up)) * b.sky[v]); };
  // the paving by the sunward house, and that house's own wall, 2 to 6 m up: neither sees the sun
  const p = light(3.8, 0.8, [0, 1, 0]), w = light(4.2, 4, [-1, 0, 0]);
  return { sun: grey(h.sun) * sun.dir[1], paving: grey(p), wall: grey(w), blue: p[2] / p[0] };
}
describe('noon', () => {
  // (light that falls, before the film. The target, docs/look/noon/c-from-the-roof-walk.jpg: 7.2 to 1 on the paving, and warm in the shade)
  it('leaves a tenth to a fourth of the sun\'s light in the shade, and the shade is not blue', () => {
    const all = [9.5, 12.5, 16.2].map((h) => ({ h, ...shade(hourAt(h)) })); if (process.env.SAY) console.log(all.map((q) => `${q.h}: sun ${q.sun.toFixed(1)}, paving ${(q.paving / q.sun).toFixed(3)}, wall ${(q.wall / q.sun).toFixed(3)}, blue ${q.blue.toFixed(2)}`).join('\n'));
    for (const q of all) for (const v of [q.paving, q.wall]) { expect(v / q.sun).toBeGreaterThan(0.1); expect(v / q.sun).toBeLessThan(0.27); }
    expect(all[1].blue).toBeLessThan(1.1);
    // the broken twin: thrown light held as low as at night
    expect(shade({ ...hourAt(12.5), thrown: hourAt(22).thrown, round: [0, 0, 0] }).wall / all[1].sun).toBeLessThan(0.1);
  });
});
describe('the film', () => {
  it('is the day\'s in an open street, and stays the deep\'s under a wide roof, at night and in the rain', () => {
    const open = (boxes: typeof street): number => { const b = new Baker(COARSE, new Boxes(upright(boxes)), new Map()); b.bake([-20, -4, -20], new Float32Array(0), new Float32Array(256).fill(1), sunOf(hourAt(12.5))); return b.airy()[(20 * COARSE.ny + 4) * COARSE.nx + 20] / 255; };
    const sunny = open(street), roofed = open([...street, { x: 0, y: 17, z: 0, hx: 90, hy: 1, hz: 90 }]), noon = hourAt(12.5);
    expect(filmAt(noon, sunny)).toBeGreaterThan(0.75); expect(filmAt(noon, roofed)).toBe(0); expect(filmAt(hourAt(22), sunny)).toBe(0);
    // the eye opens for the shade in a covered walk by day (0.21 of the sky there), not in a sunny street (0.6), nor in the deep, nor by night
    expect(shadeAt(noon, 0.21)).toBeGreaterThan(0.75); expect(shadeAt(noon, 0.6)).toBe(0); expect(shadeAt(noon, 0.07)).toBe(0); expect(shadeAt(hourAt(22), 0.21)).toBe(0); expect(filmAt(under(noon, WEATHER.rain), sunny)).toBe(0);
  });
});
describe('lamps by day', () => {
  // (the share of the sky: 0.5 in the open market, 0.23 to 0.37 in a lane between high houses, 0.05 deep in a gorge)
  it('go out in the open market and burn on in the lanes and the deep, at the same hour', () => {
    const noon = hourAt(12.5).day; expect(burning(0.5, noon)).toBeLessThan(0.05); expect(burning(0.35, noon)).toBeGreaterThan(0.5); expect(burning(0.25, noon)).toBeGreaterThan(0.9); expect(burning(0.05, noon)).toBe(1);
    for (const h of [5, 19.5, 23]) expect(burning(0.9, hourAt(h).day)).toBe(1);
  });
  it('burn in the deep street of picture 02b, up to its upper windows', () => { expect(burning(0.4, under(hourAt(16.8), WEATHER.rain).day)).toBe(1); });
  it('leave the grids with their light', () => {
    const b = new Baker(FINE, new Boxes(upright([])), new Map()), l = Float32Array.from([0, 3, 0, 8, 9, 9, 9, 0]), on = new Float32Array([1]), dark = { dir: [0, -1, 0] as const, colour: [0, 0, 0] as const }, sum = (burns: number[]): number => { b.bake([-20, -2, -20], l, on, dark, Float32Array.from(burns)); return b.lit.reduce((x, y) => x + y, 0); };
    expect(sum([1])).toBeGreaterThan(1); expect(sum([0])).toBe(0); expect(b.open(l)[0]).toBeGreaterThan(0.5);
  });
});
