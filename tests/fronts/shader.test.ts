// What the graphics chip is given for the fronts: only bars leave dots out, nothing that asks its neighbour dots stands behind an If, and every one of their materials lies in the city's haze.
import { writeFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { float, output, vec4 } from 'three/tsl';
import { cityWalls } from '../../pages/city/look';
import { Middle } from '../../src/fronts/middle';
import { drawn } from '../../src/look/far/cells';
import { awningMaterial, clothMaterial, leafMaterial } from '../../src/look/green/leaf-material';
import { goodsMaterial } from '../../src/look/green/goods';
import { paneMaterial, paneMesh } from '../../src/look/parts/panes';
import { boardMaterial } from '../../src/look/parts/boards';
import { glassMaterial, middleMaterials } from '../../src/look/parts/middle';
import { scanMaterial, weather } from '../../src/look/scans/material';
import { SCANS } from '../../src/look/scans/scans';

// (its letters are drawn on a page's canvas, and there is no page here)
vi.mock('../../pages/city/letters', async () => { const { Texture } = await import('three/webgpu'); return { letters: () => new Texture(), ROWS: 12, NAMES: [] }; });

/** the shader's own text, without a graphics chip */
function written(mesh: THREE.Mesh, name: string, fog: unknown = null): string {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement, r = new THREE.WebGPURenderer({ canvas }) as unknown as Record<string, any>;
  r.hasFeature = () => true; r._bindings = undefined; const camera = new THREE.PerspectiveCamera(), scene = new THREE.Scene(); scene.add(mesh); const b = r.backend.createNodeBuilder(mesh, r); b.scene = scene; b.camera = camera; b.material = mesh.material; b.context.material = mesh.material;
  b.lightsNode = r.lighting.getNode(scene, camera); b.environmentNode = null; b.fogNode = fog; b.clippingContext = null; b.build(); if (process.env.SHOW) writeFileSync(`${process.env.SHOW}-${name}.wgsl`, b.fragmentShader); return b.fragmentShader as string;
}
/** all that stands behind an If or in an Else, and the lines before it */
function behindIfs(text: string): string[] {
  const out: string[] = []; for (const m of text.matchAll(/\bif \(.*\{|\belse \{/g)) { let deep = 1, i = m.index + m[0].length; const from = i; while (deep && i < text.length) { if (text[i] === '{') deep++; else if (text[i] === '}') deep--; i++; } out.push(text.slice(from, i)); } return out;
}
const mesh = (m: THREE.Material): THREE.Mesh => new THREE.Mesh(drawn(new Middle([0, 0, 0]).seed()), m);

test('walls leave no dot out, bars do', () => {
  const { solid, bars } = middleMaterials(weather()), walls = written(mesh(solid), 'solid'); expect(walls).not.toContain('discard'); expect(written(mesh(bars), 'bars')).toContain('discard');
  expect(behindIfs(walls).length).toBeGreaterThan(1); for (const q of behindIfs(walls)) expect(q).not.toMatch(/dpdx|dpdy|fwidth|textureSample\(/);
});
test('what a house shows only from afar is reckoned behind an If', () => {
  const g = new THREE.BoxGeometry(); g.setAttribute('tone', new THREE.BufferAttribute(new Uint8Array(24 * 4), 4, true)); const text = written(new THREE.Mesh(g, cityWalls(Array.from({ length: 200 }, (_, i) => i * 70000), float(1) as never)), 'city'), far = behindIfs(text).filter((q) => q.includes('3700.0')).sort((a, b) => a.length - b.length)[0]!;
  // (the houses as a whole stand behind an If too, that of their kind of wall: this is the innermost)
  expect(text.split('3700.0').length).toBe(far.split('3700.0').length); expect(far.length).toBeLessThan(6000); expect(far).not.toMatch(/dpdx|dpdy|fwidth|textureSample\(/);
  // Furniture belongs only behind a lit pane large enough to resolve it.
  // Keep derivatives above the pixel-dependent branch and sample no map there.
  const rooms = behindIfs(text).filter(q => q.includes('roomDepth')).sort((a, b) => a.length - b.length);
  expect(rooms.length).toBeGreaterThan(0);
  expect(rooms[0]).toContain('roomHit');
  expect(rooms[0]).not.toMatch(/dpdx|dpdy|fwidth|textureSample|discard/);
  expect(rooms[0]!.length).toBeLessThan(8500);
  // Mineral runs and occlusion under the sills use the existing wall
  // samples. The far skyline and wide roofs skip this work entirely.
  const reveals = behindIfs(text).filter(q => q.includes('sillShadow')).sort((a, b) => a.length - b.length);
  expect(reveals.length).toBeGreaterThan(0);
  expect(reveals[0]).toContain('sillRun');
  expect(text).toContain('limeRepair');
  expect(text).toContain('leakingJoint');
  expect(reveals[0]).not.toMatch(/dpdx|dpdy|fwidth|textureSample|discard/);
  expect(reveals[0]!.length).toBeLessThan(5800);
});
test('an occupied wet shopfront leaves eleven of sixteen texture slots to the city lights, weather and depth', () => {
  const pictures = { rooms: new THREE.Texture(), alcoves: new THREE.Texture(), neighbours: new THREE.Texture(), probes: new THREE.Texture() };
  const panes = paneMesh([{ at: [0,0,0], right: [1,0,0], up: [0,1,0], wide: 1, tall: 1.6, room: 3, lit: .5, who: .6 }]);
  const sky = { ...weather(), runoff: vec4(.4,.7,.9,1), seconds: float(2), day: float(.25) };
  const m = paneMaterial(pictures, new THREE.Texture(), sky);
  const text = written(new THREE.Mesh(panes,m), 'glazed');
  expect(text.match(/texture_2d</g)).toHaveLength(5);
  expect(text).toContain('textureSampleGrad');
  for (const q of behindIfs(text)) expect(q).not.toMatch(/dpdx|dpdy|fwidth|textureSample\(/);
});

test('the haze lies before every material of the houses', () => {
  const pic = (): THREE.CompressedArrayTexture => new THREE.CompressedArrayTexture([{ data: new Uint8Array(16 * SCANS.length), width: 4, height: 4 }] as never, 4, 4, SCANS.length, THREE.RGBA_BPTC_Format), t = new THREE.DataTexture(new Uint8Array(4), 1, 1), dirt = { streaks: t, noise: t }, sky = weather(), haze = vec4(output.rgb.mul(.4242), 1);
  const all: Record<string, THREE.Material> = { ...middleMaterials(sky), glass: glassMaterial(sky), walls: scanMaterial({ nodes: {}, colour: pic(), relief: pic() } as never, dirt, sky), leaves: leafMaterial(t).material, washing: clothMaterial(t).material, awnings: awningMaterial({ paint: t, creases: t, wear: t }).material, goods: goodsMaterial({ paint: t, form: t }), boards: boardMaterial({ texture: t } as never, t, sky), city: cityWalls(Array.from({ length: 200 }, (_, i) => i * 70000), float(1) as never) };
  for (const [name, m] of Object.entries(all)) { const g = drawn(new Middle([0, 0, 0]).seed()), n = g.attributes.position!.count; for (const [k, size] of [['uv', 2], ['aPane', 4], ['aTint', 3], ['aFar', 4], ['color', 3], ['aBoard', 4]] as const) if (!g.attributes[k]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * size), size)); expect((m as THREE.Material & { fog?: boolean }).fog, name).toBe(true); expect(written(new THREE.Mesh(g, m), name, haze), name).toContain('0.4242'); }
});
