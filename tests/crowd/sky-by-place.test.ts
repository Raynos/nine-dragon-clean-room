// The sky's own light on people goes by how much sky there is where they stand: deep in the city none of it, on an open square all.
import * as THREE from 'three/webgpu';
import { float, vec3 } from 'three/tsl';
import { afterEach, expect, it, vi } from 'vitest';
import { inCity, OPEN, SKY, skyLight } from '../../src/crowd/sky';

afterEach(() => { OPEN.now = null; OPEN.city = null; });
const cloth = (): THREE.MeshStandardNodeMaterial => { const m = new THREE.MeshStandardNodeMaterial(); m.colorNode = vec3(0.5, 0.4, 0.3); return m; };

it('asks the place for its sky once, at the corners of a body and in no dot of the picture', () => {
  const share = float(0.5), corners = vi.spyOn(share as unknown as { toVertexStage(): unknown }, 'toVertexStage'), asks = vi.fn(() => share); OPEN.now = asks;
  const m = cloth(); skyLight(m); expect(asks).toHaveBeenCalledTimes(1); expect(corners).toHaveBeenCalledTimes(1); expect(m.emissiveNode).toBeTruthy();
});
it('leaves a mission with a light of its own as it is, even while the city is open', () => {
  const city = vi.fn(() => float(0)); OPEN.city = city; const m = cloth(); skyLight(m); expect(city).not.toHaveBeenCalled(); expect(m.emissiveNode).toBeTruthy();
});
/** is that number among those a shader reads? */
const reads = (m: THREE.MeshStandardNodeMaterial, what: unknown): boolean => { const seen = new Set<unknown>(), go = (n: any): boolean => { if (seen.has(n)) return false; seen.add(n); return n.uuid === (what as { uuid: string }).uuid || [...n.getChildren()].some(go); }; return go(m.emissiveNode); };
it('gives the city its own strength, which no mission in it can change', () => {
  OPEN.now = () => float(1); const m = cloth(); skyLight(m); expect(reads(m, OPEN.much)).toBe(true); expect(reads(m, SKY.much)).toBe(false); OPEN.now = null; const own = cloth(); skyLight(own); expect(reads(own, OPEN.much)).toBe(false); expect(reads(own, SKY.much)).toBe(true);
});
it('holds as long as anybody of the city is still being made, and no longer', async () => {
  const city = (): unknown => float(1); OPEN.city = city; let one = (): void => undefined, two = one; const a = inCity(() => new Promise<void>((r) => { one = r; })), b = inCity(() => new Promise<void>((r) => { two = r; })); expect(OPEN.now).toBe(city);
  one(); await a; await Promise.resolve(); expect(OPEN.now).toBe(city); two(); await b; await Promise.resolve(); expect(OPEN.now).toBeNull(); expect(() => inCity(() => { throw new Error('no'); })).toThrow('no'); expect(OPEN.now).toBeNull();
});
