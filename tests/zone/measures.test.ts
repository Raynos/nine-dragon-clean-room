// How far a district's tiles and lots are is asked only every half metre he goes (src/zone/city/dress.ts `measures`), and he must never see anything coarser for it.
import { expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { LIGHT } from '../../src/look/catalogue/forms';
import { HandOver, range, type Ordered } from '../../src/look/far/hand-over';
import { Dress } from '../../src/zone/city/dress';

/** a tile whose list gets shorter with every step of the distance, in three levels */
const order = (): Ordered => { let from = 0; const levels = [0, 24, 70].map((d, l) => { const start = from, counts = Uint32Array.from({ length: 128 }, (_, b) => (400 - b * 3) * 3 / (l + 1)); from += 1200; return { from: d, start, counts }; }); return { geometry: new THREE.BufferGeometry(), levels, from: new Int32Array() } as unknown as Ordered; };
const boxes = Array.from({ length: 60 }, (_, i) => ({ low: [i * 3 - 90, 0, (i % 7) * 5 - 60], high: [i * 3 - 86, 4, (i % 7) * 5 - 55] }));
const place = () => {
  const over = new HandOver(), dress = Object.assign(Object.create(Dress.prototype) as object, { over }) as unknown as { measures(is: object): void }, lot = (x: number) => { const g = new THREE.BoxGeometry(2, 2, 2), mesh = new THREE.Mesh(g); mesh.position.set(x, 1, 0); mesh.updateMatrixWorld(); g.computeBoundingBox(); return { mesh, forms: { full: 30, light: 6 }, light: false, low: [0, 0, 0], high: [0, 0, 0], at: null }; };
  const is = { thin: boxes.map((b) => ({ ...b, order: order() }) as typeof b & { order: Ordered; d?: number; stretch?: readonly [number, number] }), lots: [-80, -20, 40, 90].map(lot) }; return { over, dress, is };
};
const truly = (over: HandOver, b: { low: number[]; high: number[] }): number => over.near(b.low, b.high);

it('nothing is ever coarser than if it were asked in every picture, nor finer than one metre nearer, and it is asked in one picture of four', () => {
  const { over, dress, is } = place(), asked = vi.spyOn(over, 'near'); let pictures = 0, asks = 0;
  for (let x = -90; x < 90; x += .09, pictures++) {
    over.look({ x, y: 1.7 + Math.sin(x) * .2, z: Math.sin(x / 9) * 12 }, 60); asked.mockClear(); dress.measures(is); if (asked.mock.calls.length) asks++;
    for (const t of is.thin) { const d = truly(over, t), [start, count] = range(t.order, d), [from, many] = t.stretch!; expect(t.d!).toBeLessThanOrEqual(d + 1e-9); expect(t.d!).toBeGreaterThan(d - 1.001); expect(from).toBeLessThanOrEqual(start); if (from === start) expect(many).toBeGreaterThanOrEqual(count); }
    for (const l of is.lots) if (l.light) expect(truly(over, l)).toBeGreaterThan(LIGHT.till);
  }
  expect(asks).toBeGreaterThan(300); expect(asks / pictures).toBeLessThan(.25);
});
it('at once when the lens is another, when he is somewhere else, when a tile is new, and when it is switched off', () => {
  const { over, dress, is } = place(), at = { x: 0, y: 2, z: 0 }, round = (v: number): number => +v.toFixed(6), d = () => is.thin.map((t) => round(t.d!)), right = () => is.thin.map((t) => round(Math.max(0, truly(over, t) * over.lens.value - .5) / over.lens.value)); over.look(at, 60); dress.measures(is); expect(d()).toEqual(right());
  over.look(at, 30); dress.measures(is); expect(d()).toEqual(right()); over.look({ ...at, x: 40 }, 30); dress.measures(is); expect(d()).toEqual(right());
  is.thin.push({ low: [50, 0, 0], high: [51, 1, 1], order: order() }); dress.measures(is); expect(d()).toEqual(right()); over.on.value = 0; dress.measures(is); expect(d().every((v) => v === 0)).toBe(true);
});
it('a lot that moves is asked in every picture in which it moved', () => {
  const { over, dress, is } = place(), l = is.lots[1]!; over.look({ x: 0, y: 2, z: 0 }, 60); dress.measures(is); expect(l.light).toBe(false); l.mesh.position.x = -120; l.mesh.updateMatrixWorld(); dress.measures(is); expect(l.light).toBe(true); expect(l.mesh.geometry.drawRange).toEqual({ start: 30, count: 6 });
});
