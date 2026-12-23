// The skin of the neck goes on under the clothes: no open edge of it may stand above a collar or a scarf.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { collar, scarf } from '../../src/faces/cloth';
import { geometry, type Head, type HeadFile } from '../../src/faces/file';
import { LOOKS, lookOf } from '../../src/faces/person';

const heads = resolve(import.meta.dirname, '../../src/faces/heads'), PARTS = 48;
const cut = (b: Buffer): ArrayBuffer => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const round = (x: number, z: number): number => Math.floor(((Math.atan2(x, z + .080) / Math.PI + 1) / 2) * PARTS) % PARTS;

/** for each direction round the neck: how high the clothes reach, and how far out */
function rim(clothes: THREE.Object3D): { high: number[]; out: number[] } {
  const high = Array<number>(PARTS).fill(-9), out = Array<number>(PARTS).fill(0), p = new THREE.Vector3();
  clothes.updateMatrixWorld(true);
  clothes.traverse((m) => {
    const at = (m as THREE.Mesh).geometry?.attributes.position; if (!at) return;
    for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); const k = round(p.x, p.z); high[k] = Math.max(high[k], p.y); out[k] = Math.max(out[k], Math.hypot(p.x, p.z + .080)); }
  });
  return { high, out };
}

/** one size of a head, read once: the open edges of its skin outside the eyes and the mouth, and how far the highest stands over the clothes there (m) */
function reads(name: string, size: string): (raised?: number, wider?: number) => { edges: number; above: number; most: number; through: number } {
  const read = (f: string): Buffer => readFileSync(resolve(heads, name, f)), file = JSON.parse(read('head.json').toString()) as HeadFile;
  const head = { file, data: { [size]: cut(read(`${size}.bin`)) } } as unknown as Head, g = geometry(head, size, false), at = g.attributes.position, index = g.index!, run = file.parts[size].same!;
  const same = new Uint16Array(head.data[size], run[0], run[1]), chin = file.lips.chin[1] / 1000, { high, out } = rim((lookOf(name, file).round === 'scarf' ? scarf : collar)(chin)), sides = new Set<number>();
  const key = (a: number, b: number): number => same[a] * 65536 + same[b];
  for (let i = 0; i < index.count; i += 3) for (let k = 0; k < 3; k++) sides.add(key(index.getX(i + k), index.getX(i + (k + 1) % 3)));
  return (raised = 0, wider = 1) => {
    const said = { edges: 0, above: 0, most: -9, through: 0 };
    // nor may a shoulder stand out through them
    for (let i = 0; i < at.count; i++) { const k = round(at.getX(i), at.getZ(i)); if (at.getY(i) < high[k] - .012 && Math.hypot(at.getX(i), at.getZ(i) + .080) * wider > out[k] * .92) said.through++; }
    for (let i = 0; i < index.count; i += 3) for (let k = 0; k < 3; k++) {
      const a = index.getX(i + k), b = index.getX(i + (k + 1) % 3); if (sides.has(key(b, a)) || same[a] === same[b]) continue;
      const y = Math.max(at.getY(a), at.getY(b)) + raised, x = (at.getX(a) + at.getX(b)) / 2, z = (at.getZ(a) + at.getZ(b)) / 2;
      if (y > chin && z > -.035) continue; // lids and lips
      const over = y - high[round(x, z)]; said.edges++; said.most = Math.max(said.most, over); if (over > -.004) said.above++;
    }
    return said;
  };
}

const names = readdirSync(heads).filter((n) => existsSync(resolve(heads, n, 'head.json')) && (LOOKS[n] || (JSON.parse(readFileSync(resolve(heads, n, 'head.json')).toString()) as HeadFile).look));
test.each(names.flatMap((n) => ['close', 'play', 'far'].filter((s) => existsSync(resolve(heads, n, `${s}.bin`))).map((s) => [n, s])))('%s, %s: the neck ends under the clothes', (name, size) => {
  const open = reads(name, size), now = open();
  console.log(name, size, 'open edges', now.edges, 'above the clothes', now.above, 'highest', (now.most * 1000).toFixed(0), 'mm; points through them', now.through);
  expect(now.edges).toBeGreaterThan(8); // it does end somewhere
  expect(open(.16).above).toBeGreaterThan(0); // and the check sees an edge that stands too high
  expect(open(0, 8).through).toBeGreaterThan(0); // (a girl's thin neck five times as wide still fits under a scarf)
  expect(now.above).toBe(0);
  expect(now.through).toBe(0);
});
