// The market's painted goods (row L12): heaps without holes, inside their trays, right side up, and far cheaper than fruit made one by one.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { bananas, fruits, heap, melon, single, type Heap, type Heaped } from '../../src/look/green/goods';
import { Green } from '../../src/look/green/green';
import { Shape } from '../../src/look/parts/shape';
import { basket, stall } from '../../src/look/things/market';

const KINDS: readonly Heaped[] = ['oranges', 'tomatoes', 'mangoes', 'greens', 'garlic', 'limes', 'fish'];
const of = (kind: Heaped, o: Heap): THREE.BufferGeometry => { const c = new Green(); heap(c, kind, o); return c.build(); };
/** of 400 looks straight down on the inner part of a heap, how many go through */
const holes = (g: THREE.BufferGeometry, wide: number, deep: number): number => { const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(); let n = 0; for (let i = 0; i < 400; i++) { ray.set(new THREE.Vector3(((i % 20 + .43) / 20 - .5) * wide * .96, 1, ((Math.floor(i / 20) + .37) / 20 - .5) * deep * .96), new THREE.Vector3(0, -1, 0)); if (!ray.intersectObject(mesh).length) n++; } return n; };
/** the part of its triangles that shows its back to the way its corners face */
const turned = (g: THREE.BufferGeometry): number => { const p = g.getAttribute('position'), n = g.getAttribute('normal'), i = g.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(); let bad = 0; for (let t = 0; t < i.count; t += 3) { a.fromBufferAttribute(p, i.getX(t)); b.fromBufferAttribute(p, i.getX(t + 1)); c.fromBufferAttribute(p, i.getX(t + 2)); m.fromBufferAttribute(n, i.getX(t)).add(new THREE.Vector3().fromBufferAttribute(n, i.getX(t + 1))).add(new THREE.Vector3().fromBufferAttribute(n, i.getX(t + 2))); if (b.sub(a).cross(c.sub(a)).dot(m) < -1e-9) bad++; } return bad / (i.count / 3); };

describe('a heap of goods', () => {
  it('has no hole, also where its painted square begins again', () => {
    for (const kind of KINDS) for (const near of [0, 1, 2] as const) for (const seed of [1, 2, 3]) expect(holes(of(kind, { seed, wide: 1.1, deep: .8, near }), 1.1, .8), `${kind} ${near} ${seed}`).toBe(0);
    const g = of('oranges', { seed: 1, wide: 1.1, deep: .8, near: 1 }), i = Array.from(g.index!.array); i.splice(300, 60); g.setIndex(i); expect(holes(g, 1.1, .8)).toBeGreaterThan(3);
  });
  it('stays on its tray, stands up in its middle and shows its upper side', () => {
    for (const kind of KINDS) for (const round of [false, true]) { const g = of(kind, { seed: 4, wide: .9, deep: .5, near: 2, round }), b = g.boundingBox!; expect(b.max.x).toBeLessThan(.452); expect(b.max.z).toBeLessThan(.252); expect(b.min.y).toBeGreaterThanOrEqual(0); expect(b.max.y, kind).toBeGreaterThan(.08); expect(b.max.y, kind).toBeLessThan(.17); expect(turned(g), kind).toBeLessThan(.02); }
    const g = of('limes', { seed: 4, wide: .9, deep: .5, near: 1 }), i = Array.from(g.index!.array); for (let t = 0; t < i.length; t += 6) [i[t + 1], i[t + 2]] = [i[t + 2]!, i[t + 1]!]; g.setIndex(i); expect(turned(g)).toBeGreaterThan(.3);
  });
  it('follows its painting: the tops of fruit stand higher than the gaps', () => { const g = of('oranges', { seed: 2, wide: .45, deep: .45, near: 2 }), p = g.getAttribute('position'), ys: number[] = []; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .1 && Math.abs(p.getZ(i)) < .1) ys.push(p.getY(i)); expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(.02); });
  it('costs 1,500 triangles at a hand’s reach, 450 across a street and 90 far away', () => { for (const [near, most] of [[2, 1500], [1, 450], [0, 90]] as const) { const c = new Green(); heap(c, 'mangoes', { seed: 1, wide: .9, deep: .47, near }); expect(c.triangles, `near ${near}`).toBeLessThan(most); expect(c.triangles).toBeGreaterThan(20); } });
});
describe('single fruit', () => {
  it('lies inside its tray, right side up, on its sloping board, and is cheap', () => {
    for (const kind of KINDS.filter(single)) for (const near of [1, 2] as const) for (const seed of [1, 2, 3]) {
      const c = new Green(); fruits(c, kind, { seed, wide: .55, deep: .45, near, slope: .14 }); const g = c.build(), b = g.boundingBox!, name = `${kind} ${near} ${seed}`;
      expect(Math.max(b.max.x, -b.min.x), name).toBeLessThan(.285); expect(Math.max(b.max.z, -b.min.z), name).toBeLessThan(.235); expect(b.min.y, name).toBeGreaterThan(-.04); expect(b.max.y, name).toBeLessThan(.25); expect(b.max.y, name).toBeGreaterThan(.09);
      expect(turned(g), name).toBeLessThan(.05); expect(holes(g, .5, .4), name).toBe(0); expect(c.triangles, name).toBeLessThan(kind === 'limes' ? 3000 : 1900);
    }
    expect(KINDS.filter(single)).toEqual(['oranges', 'tomatoes', 'mangoes', 'garlic', 'limes']);
  });
});
describe('a stall with single fruit', () => {
  it('costs more only where it is asked for', () => {
    const cost = (pieces?: boolean): number[] => [1, 2, 3, 4, 5, 6].map((seed) => { const c = new Green(); stall(new Shape(), { seed, wide: 2.7, deep: 1, near: 1, goods: ['oranges', 'greens', 'mangoes'], pieces }, c); return c.triangles; });
    const plain = cost(), fine = cost(true); expect(cost(false)).toEqual(plain); fine.forEach((n, i) => { expect(n).toBeGreaterThan(plain[i]!); expect(n - plain[i]!).toBeLessThan(900); });
  });
});
describe('whole pieces', () => {
  it('a melon lies on its foot, a bunch of bananas hangs from its hook', () => {
    for (const near of [0, 1, 2] as const) { const a = new Green(), b = new Green(); melon(a, { seed: 3, long: .34, near }); bananas(b, { seed: 3, near }); const m = a.build(), h = b.build();
      expect(m.boundingBox!.min.y).toBeGreaterThan(-.02); expect(m.boundingBox!.min.y).toBeLessThan(.03); expect(turned(m)).toBeLessThan(.05); expect(h.boundingBox!.max.y).toBeLessThan(.02); expect(h.boundingBox!.min.y).toBeLessThan(-.3); expect(h.boundingBox!.min.y).toBeGreaterThan(-.5); expect(turned(h)).toBeLessThan(.08);
      expect(a.triangles).toBeLessThan(400); expect(b.triangles).toBeLessThan(1700); } });
});
describe('a stall', () => {
  it('with painted goods costs less than half of one with fruit made one by one, and keeps its table', () => {
    const o = { seed: 11, wide: 3, goods: ['melons', 'oranges', 'tomatoes'] as const, bar: 2.2 }, was = new Shape(), s = new Shape(), c = new Green(); stall(was, o); stall(s, { ...o, near: 1 }, c);
    expect(s.triangles + c.triangles).toBeLessThan(was.triangles * .5 + 2500); expect(c.triangles).toBeGreaterThan(1000); expect(s.build().boundingBox!.max.x).toBeCloseTo(was.build().boundingBox!.max.x, 1);
    const b = new Green(), t = new Shape(); basket(t, { seed: 3, size: .5, tall: .35, full: 'garlic' }, b); expect(b.build().boundingBox!.min.y).toBeGreaterThan(.29); expect(b.build().boundingBox!.max.x).toBeLessThan(.27);
  });
});
