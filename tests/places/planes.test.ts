import { describe, expect, it } from 'vitest';
import { Build, type Part } from '../../src/places/build';
import { apart, facesOf, Planes, putApart, SAME } from '../../src/places/planes';

const put = (b: Build): Part[] => { const parts = b.parts.map((p) => ({ ...p })); putApart(parts, apart(parts)); return parts; };
const twins = (parts: readonly Part[]): number => { const all = new Planes(), list = facesOf(parts).filter((f) => f.n[1] > -0.5); for (const f of list) all.add(f); return list.filter((f) => all.near(f, SAME).length).length; };
const top = (p: Part): number => p.y + p.hy;

describe('two faces in one plane', () => {
  it('lays what is painted on a floor over it, and the smaller of two blocks over the larger', () => {
    const b = new Build();
    b.box('floor', [0, 20], [-1, 0], [0, 20]); b.box('red', [4, 6], [-0.05, 0], [4, 6], { soft: true }); b.box('slab', [10, 14], [-0.5, 0], [4, 8]);
    const [floor, red, slab] = put(b);
    expect(top(floor)).toBeCloseTo(0); expect(top(red)).toBeGreaterThan(0.018); expect(top(slab)).toBeGreaterThan(0.018);
    expect(red.hy).toBeCloseTo(0.025);
  });
  it('lifts no floor into a line that was laid on it by hand', () => {
    const b = new Build();
    b.box('floor', [0, 20], [-1, 0], [0, 20]); b.box('floor', [2, 8], [-0.6, 0], [2, 8]); b.box('wall', [3, 7], [-0.02, 0.02], [4, 5], { soft: true });
    const [, small, line] = put(b);
    expect(top(line) - top(small)).toBeGreaterThan(0.015);
  });
  it('sets a block back behind the windows of the homes it is flush with, and never moves the homes', () => {
    const b = new Build();
    b.homes({ along: 'x', at: 10, out: 1 }, [0, 12], 0, ['wwww', 'wwww'], { seed: 1 }); b.box('slab', [-2, 14], [0, 7], [6, 10]);
    const parts = put(b), was = b.parts.filter((p) => p.home !== undefined), homes = parts.filter((p) => p.home !== undefined), slab = parts[parts.length - 1];
    expect(homes).toEqual(was);
    expect(slab.z + slab.hz).toBeLessThan(9.99);
  });
  it('is done in one go: asked again, nothing is left to move', () => {
    const b = new Build();
    for (let i = 0; i < 12; i++) b.box(i % 2 ? 'slab' : 'mass', [i, i + 4], [0, 3], [0, 6 - (i % 3)], { soft: i % 4 === 0 });
    b.beam('metal', [0, 3.1, 0], [10, 3.1, 10], 2, 0.2); b.beam('red', [2, 3.1, 2], [5, 3.1, 5], 1, 0.2, { soft: true });
    const parts = put(b);
    expect(twins(b.parts)).toBeGreaterThan(0);
    expect(apart(parts)).toEqual([]);
  });
});
