// Washing (row L12): every piece hangs from its pole, faces the street, keeps to its cost and does not swing where it is held.
import { describe, expect, it } from 'vitest';
import sheet from '../../src/look/green/cloth.json';
import { Green } from '../../src/look/green/green';
import { hang, line, poles, type Piece } from '../../src/look/green/washing';
import { Shape } from '../../src/look/parts/shape';

const PIECES = [...Object.keys(sheet.pieces), 'linen'] as Piece[];
const one = (piece: Piece, seed: number, near: 0 | 1): { c: Green; wide: number } => { const c = new Green(); return { c, wide: hang(c, piece, [0, 3, 0], { seed, near }) }; };

describe('a piece of washing', () => {
  it('hangs from the pole and below it, as wide as it says', () => {
    for (const piece of PIECES) for (let seed = 1; seed <= 12; seed++) for (const near of [0, 1] as const) {
      const { c, wide } = one(piece, seed, near), b = c.build().boundingBox!; expect(b.max.y, `${piece} ${seed}`).toBeGreaterThan(2.9); expect(b.max.y, `${piece} ${seed}`).toBeLessThan(3.05); expect(b.min.y, `${piece} ${seed}`).toBeLessThan(2.72); expect(b.min.y, `${piece} ${seed}`).toBeGreaterThan(piece === 'linen' ? .7 : 1.1);
      expect(Math.abs(b.max.x - b.min.x - wide), `${piece} ${seed}`).toBeLessThan(.2); expect(Math.max(-b.min.z, b.max.z), `${piece} ${seed}`).toBeLessThan(.35);
    }
  });
  it('shows its front to the street, no triangle turned over, mirrored or not', () => {
    for (const piece of PIECES.filter((q) => !['sheet', 'quilt', 'towel', 'linen'].includes(q))) for (let seed = 1; seed <= 8; seed++) { const g = one(piece, seed, 1).c.build(), p = g.getAttribute('position'), i = g.index!, n = g.getAttribute('normal'); let turned = 0, faces = 0;
      for (let t = 0; t < i.count; t += 3) { const [a, b, c] = [i.getX(t), i.getX(t + 1), i.getX(t + 2)], z = (p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a)) - (p.getY(b) - p.getY(a)) * (p.getX(c) - p.getX(a)); if (Math.abs(z) > 2e-4) { faces++; if (Math.sign(z) !== Math.sign(n.getZ(a)) || z < 0) turned++; } } expect(turned / faces, `${piece} ${seed}`).toBeLessThan(.03); }
  });
  it('is lit evenly along the edge it is held by', () => {
    // (a direction taken across that edge pointed anywhere: light and dark tabs between the pegs. Not the towel: its rear half faces the wall)
    for (const piece of ['linen', 'trousers', 'vest'] as const) for (let seed = 1; seed <= 6; seed++) { const g = one(piece, seed, 1).c.build(), p = g.getAttribute('position'), n = g.getAttribute('normal'), high = g.boundingBox!.max.y; for (let i = 0; i < p.count; i++) if (p.getY(i) > high - .05) expect(n.getZ(i), `${piece} ${seed}`).toBeGreaterThan(.3); }
  });
  it('costs what it should', () => { for (const piece of PIECES) { expect(one(piece, 1, 1).c.triangles, piece).toBeLessThanOrEqual(300); expect(one(piece, 1, 0).c.triangles, piece).toBeLessThanOrEqual(36); } });
  it('keeps its size when it is drawn cheaply', () => { for (const piece of PIECES) for (let seed = 1; seed <= 6; seed++) { const a = one(piece, seed, 1).c.build().boundingBox!, b = one(piece, seed, 0).c.build().boundingBox!; expect(Math.abs(a.min.y - b.min.y), piece).toBeLessThan(.14); expect(Math.abs(a.max.x - b.max.x), piece).toBeLessThan(.14); } });
  it('is held at the pole and swings most at its lowest edge', () => {
    for (const piece of PIECES) { const g = one(piece, 3, 1).c.build(), p = g.getAttribute('position'), w = g.getAttribute('aWind'); let top = 0, low = 0; const b = g.boundingBox!; for (let i = 0; i < p.count; i++) { if (p.getY(i) > b.max.y - .04) top = Math.max(top, w.getX(i)); if (p.getY(i) < b.min.y + .06) low = Math.max(low, w.getX(i)); } expect(top, piece).toBeLessThan(.12); expect(low, piece).toBeGreaterThan(top + .15); }
  });
});
describe('poles and lines', () => {
  it('stay between their ends, and within their cost', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const c = new Green(), s = new Shape(); poles(c, s, { seed, wide: 3, out: .9, near: 1 }); const b = c.build().boundingBox!; expect(c.triangles, `${seed}`).toBeGreaterThan(300); expect(c.triangles, `${seed}`).toBeLessThan(3200); expect(b.min.x, `${seed}`).toBeGreaterThan(-1.7); expect(b.max.x, `${seed}`).toBeLessThan(1.8); expect(b.min.z, `${seed}`).toBeGreaterThan(.05); expect(b.min.y, `${seed}`).toBeGreaterThan(-1.9);
      const d = new Green(); line(d, null, [-3, 5, 0], [3, 5.4, -.5], { seed, near: 0 }); const e = d.build().boundingBox!; expect(d.triangles, `${seed}`).toBeLessThan(400); expect(e.min.x, `${seed}`).toBeGreaterThan(-3); expect(e.max.x, `${seed}`).toBeLessThan(3.1); expect(e.max.y, `${seed}`).toBeLessThan(5.45);
    }
  });
  it('is the same again from the same seed, and another from another', () => { const make = (seed: number): number[] => { const c = new Green(); poles(c, null, { seed, wide: 3, near: 0 }); return Array.from(c.build().getAttribute('position').array); }; expect(make(4)).toEqual(make(4)); expect(make(4)).not.toEqual(make(5)); });
  it('hangs whites when asked for whites: larger cloths, in the same draw, and as a rule unchanged', () => {
    const wash = (o: object): Green => { const g = new Green(); poles(g, null, { seed: 4, near: 1, wide: 5, rows: 1, ...o }); return g; }, big = wash({ only: 'whites' }).build().boundingBox!, odd = wash({}).build().boundingBox!;
    expect(odd.min.y - big.min.y).toBeGreaterThan(.2); expect(big.max.x - big.min.x).toBeLessThan(5.8); expect(wash({ only: 'whites' }).triangles).toBeLessThan(2200);
    // smooth: the same cloth, flatter. How far a sheet's points lie before and behind its middle
    const rough = (smooth: number): number => { const g = new Green(); hang(g, 'shirt', [0, 3, 0], { seed: 5, near: 1, smooth }); const p = g.build().getAttribute('position'), z = Array.from({ length: p.count }, (_, i) => p.getZ(i)), m = z.reduce((q, v) => q + v, 0) / z.length; return Math.sqrt(z.reduce((q, v) => q + (v - m) ** 2, 0) / z.length); }; expect(rough(1)).toBeLessThan(rough(0) * .5); expect(wash({ smooth: 0 }).build().boundingBox).toEqual(wash({}).build().boundingBox);
    expect(wash({ only: ['linen'], size: 1.3 }).build().boundingBox!.min.y).toBeLessThan(wash({ only: ['linen'] }).build().boundingBox!.min.y - .2); expect(wash({ only: undefined }).triangles).toBe(wash({}).triangles);
  });
  it('hangs old clothes when asked for faded ones, deeper when asked for that', () => {
    const wash = (o: object): Green => { const g = new Green(); line(g, new Shape(), [-3, 5, 0], [3, 5, 0], { seed: 41, near: 1, smooth: .7, ...o }); return g; };
    expect(wash({ sag: .12 }).build().boundingBox!.min.y).toBeLessThan(wash({}).build().boundingBox!.min.y - .1);
    for (let seed = 1; seed <= 12; seed++) { const g = wash({ seed, only: 'faded' }), b = g.build().boundingBox!; expect(g.triangles, `${seed}`).toBeGreaterThan(500); expect(g.triangles, `${seed}`).toBeLessThan(4200); expect(b.min.x, `${seed}`).toBeGreaterThan(-3.1); expect(b.max.x, `${seed}`).toBeLessThan(3.1); expect(b.max.y, `${seed}`).toBeLessThan(5.1); }
  });
  it('lets sleeves hang free of a shirt held by its shoulders, and sews a patch on its front', () => {
    const shirt = (o: object, seed = 5): Green => { const g = new Green(); hang(g, 'shirt', [0, 3, 0], { seed, near: 1, ...o }); return g; }, wide = (g: Green): number => { const b = g.build().boundingBox!; return b.max.x - b.min.x; };
    expect(wide(shirt({ shoulders: true }))).toBeLessThan(wide(shirt({})) * .85); expect(shirt({ patch: true }).triangles - shirt({}).triangles).toBe(18);
    for (let seed = 1; seed <= 8; seed++) {
      const g = shirt({ shoulders: true, hem: .03, patch: true }, seed).build(), p = g.getAttribute('position'), i = g.index!; let back = 0;
      for (let t = 0; t < i.count; t += 3) { const [a, b, c] = [i.getX(t), i.getX(t + 1), i.getX(t + 2)]; if ((p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a)) - (p.getY(b) - p.getY(a)) * (p.getX(c) - p.getX(a)) < -2e-4) back++; }
      expect(back / (i.count / 3), `${seed}`).toBeLessThan(.06);
    }
  });
});
