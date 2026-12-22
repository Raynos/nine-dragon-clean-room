// Zhen's long hair in quick turns of her head: no hair may go through the shoulder it lies on.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { collar } from '../../src/faces/cloth';
import { geometry, type Head, type HeadFile } from '../../src/faces/file';
import { Ground, Sway } from '../../src/faces/sway';
import { chainsOf, neck } from '../../src/faces/person';

const at = (f: string): Buffer => readFileSync(resolve(import.meta.dirname, '../../src/faces/heads/zhen', f));
const file = JSON.parse(at('head.json').toString()) as HeadFile, bin = at('hair.bin');
const close = at('close.bin'), cut = (b: Buffer): ArrayBuffer => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const head = { file, data: { hair: cut(bin), close: cut(close) } } as unknown as Head;
const hair = geometry(head, 'hair', false), place = hair.attributes.position, bone = hair.attributes.skinIndex, much = hair.attributes.skinWeight;

/** turns her head left, right and down for three seconds; gives back the most points under the cloth in any frame, and the deepest (m) */
function turning(slides: boolean): { points: number; deep: number; swing: number } {
  const clothes = collar(file.lips.chin[1] / 1000), meshes: THREE.Mesh[] = [];
  clothes.traverse((m) => { if ((m as THREE.Mesh).isMesh && (m as THREE.Mesh).geometry.index) meshes.push(m as THREE.Mesh); });
  const sheet = meshes.filter((m) => m.name === 'shoulders'), over = Ground.under(sheet), chains = chainsOf(file), sway = new Sway(chains, slides ? Ground.under(meshes) : null);
  // what is true is read off the cloth again, on other places than the hair itself used
  const shoulder = Ground.under(sheet, .0019, 0);
  const skull = new THREE.Matrix4(), joints = chains.flatMap((c) => c.rest.map(() => new THREE.Matrix4()));
  neck(file, 0, 0, skull); sway.settle(skull);
  const worst = { points: 0, deep: 0, swing: 0 }, p = new THREE.Vector3(), q = new THREE.Vector3(), sum = new THREE.Vector3();
  for (let f = 0; f <= 180; f++) {
    const t = f / 60, ease = (a: number, b: number): number => { const s = Math.min(1, Math.max(0, (t - a) / (b - a))); return s * s * (3 - 2 * s); };
    neck(file, 1.05 * ease(.1, .45) - 2.1 * ease(1, 1.5) + 1.05 * ease(2.1, 2.5), .3 * ease(1.6, 2), skull);
    sway.step(skull, 1 / 60); sway.bones(skull, joints);
    if (f % 6) continue;
    const all = [skull, skull, ...joints]; let under = 0;
    for (let i = 0; i < place.count; i++) {
      p.fromBufferAttribute(place, i); sum.set(0, 0, 0);
      for (const k of [0, 1]) { const w = much.getComponent(i, k); if (w) sum.addScaledVector(q.copy(p).applyMatrix4(all[bone.getComponent(i, k)]), w); }
      if (slides) over.over(sum);
      const h = shoulder.at(sum.x, sum.z), in_ = h < -8 ? 0 : h - sum.y;
      if (in_ > .002) { under++; worst.deep = Math.max(worst.deep, in_); }
      if (i % 50 === 0) worst.swing = Math.max(worst.swing, sum.distanceTo(q.copy(p).applyMatrix4(skull)));
    }
    worst.points = Math.max(worst.points, under);
  }
  return worst;
}

test('the hair lies on her shoulder while the head turns, and never goes through it', () => {
  const good = turning(true), bad = turning(false);
  console.log('points of hair', place.count, 'with the shoulder', good, 'without it', bad);
  expect(bad.points).toBeGreaterThan(500); // the check itself sees a hair in a shoulder
  expect(good.points).toBe(0);
  expect(good.swing).toBeGreaterThan(.05); // and the hair does move of itself
});
