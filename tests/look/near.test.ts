import { writeFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { float } from 'three/tsl';
import { cityWalls } from '../../pages/city/look';
import { near } from '../../src/look/near/slot';
import { filmOf } from '../../src/look/light/reflections';
import { MADE, ORDER, PICKS } from '../../src/look/near/near';
import { SCANS } from '../../src/look/scans/scans';
import { joinMesh } from '../../src/page/cells';

// (its letters are drawn on a page's canvas, and there is no page here)
vi.mock('../../pages/city/letters', async () => { const { Texture } = await import('three/webgpu'); return { letters: () => new Texture(), ROWS: 12, NAMES: [] }; });

vi.mock('../../src/look/green/cliff', () => ({ rockSheets: () => new Promise(() => undefined) }));

describe('the near material of the plain city', () => {
  it('wears only scans that are there, and has some for walls and for floors', () => {
    expect(PICKS.length).toBe(ORDER.length * 2);
    for (const [a, b, c, many] of PICKS) { expect(many).toBeGreaterThan(0); for (const k of [a, b, c]) expect(SCANS[k]).toBeTruthy(); }
    for (const m of ORDER) expect(MADE[m].wall.length).toBeLessThanOrEqual(3);
  });
  it('knows which end of its face every corner is at, as the city lays its boxes', () => {
    const half = [1, 2, 3], m = joinMesh([{ x: 0, y: 0, z: 0, hx: 1, hy: 2, hz: 3, tone: 'wall', paint: { as: 16, tint: 0 } }], undefined, [0, 0, 0]);
    expect(m.pos.length / 3).toBe(24);
    for (let f = 0; f < 6; f++) {
      const seen = new Set<string>(); let axis = 0;
      for (let i = f * 4; i < f * 4 + 4; i++) {
        axis = [0, 1, 2].findIndex((k) => Math.abs(m.nrm[i * 4 + k]!) === 127); const p = [0, 1, 2].map((k) => m.pos[i * 3 + k]! / half[k]!), byte = m.nrm[i * 4 + 3]! & 255, high = byte > 127;
        expect(byte & 127).toBe(16); expect(high, `corner ${i}`).toBe(p[axis === 1 ? 2 : 1]! > 0); seen.add(`${high} ${m.paint![i * 3 + 1]}`);
      }
      // (all four corners differ in the two numbers, and across runs from 0 to 1: so both edges of both ways are known)
      expect([...seen].sort(), `face ${f}`).toEqual(['false 0', 'false 1', 'true 0', 'true 1']);
    }
  });
  it('can be written out for the graphics chip, with four reads of the scans, fourteen of the two pictures of rock (none beyond 140 m), and one of the sheet of runs', () => {
    const pic = (): THREE.CompressedArrayTexture => new THREE.CompressedArrayTexture([{ data: new Uint8Array(16 * SCANS.length), width: 4, height: 4 }] as never, 4, 4, SCANS.length, THREE.RGBA_BPTC_Format), scans = { nodes: {}, colour: pic(), relief: pic() };
    const sheet = new THREE.DataTexture(new Uint8Array(4), 1, 1); sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.magFilter = THREE.LinearFilter; const palette = Array.from({ length: 200 }, (_, i) => i * 70000), m = cityWalls(palette, float(1) as never, near({ scans: scans as never, dirt: { streaks: sheet } })), g = new THREE.BoxGeometry(); g.setAttribute('tone', new THREE.BufferAttribute(new Uint8Array(24 * 4), 4, true));
    expect(filmOf(m)).toBeDefined();
    expect(filmOf(cityWalls(palette, float(1) as never))).toBeUndefined();
    const text = written(new THREE.Mesh(g, m));
    if (process.env.SHOW) writeFileSync(process.env.SHOW, text);
    expect(text.match(/textureSampleGrad\(/g)?.length).toBe(19); expect(text).toContain('mat3x3');
    // (nothing that asks its neighbour dots may stand behind the If)
    const of = [...text.matchAll(/var (\w+) : texture_2d_array/g)].map((q) => `textureSampleGrad( ${q[1]},`), at = of.flatMap((q) => [text.indexOf(q), text.lastIndexOf(q)]); expect(of).toHaveLength(2); const inside = text.slice(Math.min(...at), Math.max(...at)); expect(inside).not.toMatch(/dpdx|dpdy|textureSample\(/);
  });
});

/** the shader's own text, without a graphics chip */
function written(mesh: THREE.Mesh): string {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement, r = new THREE.WebGPURenderer({ canvas }) as unknown as Record<string, any>;
  r.hasFeature = () => true; r._bindings = undefined; const camera = new THREE.PerspectiveCamera(), scene = new THREE.Scene(); scene.add(mesh); const b = r.backend.createNodeBuilder(mesh, r); b.scene = scene; b.camera = camera; b.material = mesh.material; b.context.material = mesh.material;
  b.lightsNode = r.lighting.getNode(scene, camera); b.environmentNode = null; b.fogNode = null; b.clippingContext = null; b.build(); return b.fragmentShader as string;
}
