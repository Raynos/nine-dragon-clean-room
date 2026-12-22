import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { ZHEN } from '../../src/duel/body';
import { Geo } from '../../src/hero/geo';
import { create } from '../../src/hero/hero';

describe('a sleeve', () => {
  it('is closed all along its seam, however its folds wander', () => {
    const g = new Geo(), rings = Array.from({ length: 5 }, (_, i) => ({ c: new THREE.Vector3(0, i * 0.1, 0), rx: 0.1, rz: 0.1, q: new THREE.Quaternion(), s: i, v: i * 0.1, n: 2 }));
    g.tube(rings as unknown as Parameters<Geo['tube']>[0], 12, { mat: 0, skin: () => {}, disp: (_r, _i, a) => 0.004 * a });
    for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) expect(g.pos[(i * 13 + 12) * 3 + k]).toBeCloseTo(g.pos[i * 13 * 3 + k], 6);
  });
  it('and nobody\'s clothes have an edge where there should be none: Zhen\'s sleeves', () => {
    const h = create(ZHEN.params, ZHEN.seed, 'npc', { outfit: ZHEN.outfit }), gear = h.meshes.map((q) => (q as THREE.Mesh).geometry), one = (p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number): string => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(5)).join();
    // edges that only one triangle has, at the height of the upper arm and far out from the trunk
    const { m } = h.rig; let open = 0, looked = 0;
    for (const geo of gear) { const p = geo.attributes.position, ix = geo.index!, seen = new Map<string, number>(), at = new Map<string, number>();
      for (let t = 0; t < ix.count; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const i = ix.getX(t + a), j = ix.getX(t + b), k = [one(p, i), one(p, j)].sort().join('|'); seen.set(k, (seen.get(k) ?? 0) + 1); at.set(k, i); }
      for (const [k, n] of seen) { const i = at.get(k)!, x = Math.abs(p.getX(i)); if (x > 0.24 && x < 0.4 && Math.abs(p.getY(i) - m.shY) < 0.12) { looked++; if (n === 1) open++; } } }
    expect(looked).toBeGreaterThan(40); expect(open).toBe(0);
  });
});
