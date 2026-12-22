// No rain under any roof (row L9), against the slow and certain way: follow each drop back up to the sky through every box.
import { describe, expect, it } from 'vitest';
import { Boxes, upright } from '../../../src/look/light/boxes';
import { SHELTER, rainsAt, roofsRound } from '../../../src/look/light/roofs';

/** streets on streets, bridges, thin canopies, turned roofs, and houses whose tops nobody sees from the street */
const town = (): Boxes => { let s = 5; const r = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return new Boxes(upright(Array.from({ length: 268 }, (_, i) => { const a = r() * Math.PI; return { x: r() * 70 - 35, y: r() * 90 - 45, z: r() * 70 - 35, hx: 0.4 + r() * 8, hy: i > 259 ? 90 + r() * 90 : i % 3 ? 0.12 : 1 + r() * 6, hz: 0.4 + r() * 8, ...(i % 4 === 0 ? { rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } } : {}) }; }))); };
const boxes = town();
const count = (lean: [number, number], broken = false, bare = false): { wrong: number; wet: number; open: number; dry: number } => {
  const m = roofsRound(boxes, 3, 2, -4, lean), l = Math.hypot(lean[0], 1, lean[1]), out = { wrong: 0, wet: 0, open: 0, dry: 0 }; let s = 9; const r = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // broken on purpose: the old way, one roof height a spot whatever the wind does
  const told = broken ? { ...m, lean: [0, 0] as const } : bare ? { ...m, spare: m.land } : m;
  for (let n = 0; n < 20000; n++) {
    const x = 3 + (r() - 0.5) * 50, y = 2 + (r() - 0.5) * 40, z = -4 + (r() - 0.5) * 50, up = SHELTER - (y - m.y) - 0.5, X = [x, x - lean[0] * up], Z = [z, z - lean[1] * up], B = boxes.at;
    if (boxes.near(x, y, z, x, y, z).length) continue;
    // (every box that could stand in the drop's way, and no other: the way back up is a straight line)
    const list: number[] = []; for (let q = 0; q < boxes.count; q++) { const o = q * 6; if (B[o + 1] < m.y + SHELTER && B[o + 4] > y && B[o] < Math.max(...X) && B[o + 3] > Math.min(...X) && B[o + 2] < Math.max(...Z) && B[o + 5] > Math.min(...Z)) list.push(q); }
    const free = boxes.ray(x, y, z, -lean[0] / l, 1 / l, -lean[1] / l, up * l, list) >= up * l - 1e-6, says = rainsAt(told, x, y, z);
    if (free) { out.open++; if (!says) out.dry++; } if (says) { out.wet++; if (!free) out.wrong++; }
  }
  return out;
};

describe('rain', () => {
  it('never falls under a roof, straight or blown', () => {
    for (const lean of [[0, 0], [0.25, 0.1], [-0.5, 0.35]] as [number, number][]) { const c = count(lean); expect(c.wrong).toBe(0); expect(c.wet).toBeGreaterThan(1000); expect(c.dry / c.open).toBeLessThan(0.3); }
  });
  it('leaves open air dry only within a texel of an edge', () => { for (const lean of [[0, 0], [-0.5, 0.35]] as [number, number][]) { const c = count(lean, false, true); expect(c.dry / c.open).toBeLessThan(0.06); } });
  it('does, when the wind is left out: the check can fail', () => { expect(count([-0.5, 0.35], true).wrong).toBeGreaterThan(100); });
  it('drips from the edges of roofs, down to what is under them', () => { const m = roofsRound(boxes, 3, 2, -4, [0, 0]); expect(m.count).toBeGreaterThan(20); for (let i = 0; i < m.count; i++) expect(m.drips[i * 4 + 3]).toBeGreaterThan(0.5); console.log(`roofs: ${m.ms.toFixed(0)} ms, ${m.count} drips`); });
});
