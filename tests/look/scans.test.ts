import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import list from '../../src/look/scans/sets.json';
import { layerOf, place, SCANS } from '../../src/look/scans/scans';
import * as THREE from 'three/webgpu';
import { uniformArray, uv } from 'three/tsl';
import { CLEARER, PIECES, RIBBED, scanMaterial, weather, ZINC } from '../../src/look/scans/material';
// @ts-expect-error plain JavaScript
import { choices } from '../../tools/look/judge/prefer.mjs';

const FILES = join(import.meta.dirname, '../../src/look/scans/files');

describe('the 24 scanned surfaces and their shared atlas', () => {
  it('finds every surface at its published layer and reports unknown scans', () => {
    for (const [layer, scan] of list.sets.entries()) expect(layerOf(scan.id)).toBe(layer);
    expect(() => layerOf('missing')).toThrow('no scanned surface called missing');
  });
  it('are the kinds the plan names, in their numbers', () => {
    const count: Record<string, number> = {};
    for (const s of list.sets) count[s.kind] = (count[s.kind] ?? 0) + 1;
    expect(count).toEqual({ concrete: 5, tile: 4, plaster: 3, metal: 4, timber: 2, paving: 3, roofing: 2, rock: 1 });
  });
  it('each say who made them, where, and that anyone may use them', () => {
    for (const s of list.sets) { expect(s.licence).toBe('CC0-1.0'); expect(s.by).toBeTruthy(); expect(s.page).toMatch(/^https:\/\/polyhaven\.com\//); }
  });
  it('that show how they were put together from afar are all known', () => {
    const known = new Set(list.sets.map((x) => x.id)), strange = (ids: string[]): string[] => ids.filter((id) => !known.has(id));
    expect(strange([...Object.keys(PIECES), ...Object.keys(CLEARER), ...Object.keys(RIBBED), ...Object.keys(ZINC)])).toEqual([]); expect(strange(['concrete-kast'])).toEqual(['concrete-kast']);
  });
  it('are packed, both pictures of each, and none is over 2 MB', () => {
    const here = readdirSync(FILES).sort();
    expect(here).toEqual(SCANS.flatMap((s) => [`${s.id}.colour.ktx2`, `${s.id}.relief.ktx2`]).sort());
    for (const f of here) expect(statSync(join(FILES, f)).size).toBeLessThan(2e6);
  });
});

// A chip may allow no more than 12 uniform buffers in one shader, and every table is one. With ten tables of its own the walls'
// material left so little room for the lights that on one page every scanned wall vanished.
describe('the tables of the walls\' material', () => {
  type Nodes = { traverse: (each: (n: { type?: string; isArrayBufferNode?: boolean }) => void) => void } | null;
  const tables = (mat: THREE.MeshStandardNodeMaterial): number => {
    const found = new Set<unknown>();
    for (const n of [mat.colorNode, mat.roughnessNode, mat.metalnessNode, mat.aoNode, mat.normalNode, mat.emissiveNode] as unknown as Nodes[]) n?.traverse((x) => { if (x.isArrayBufferNode) found.add(x); });
    return found.size;
  };
  it('are at most four', () => {
    const t = new THREE.Texture(), a = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1);
    expect(tables(scanMaterial({ colour: a, relief: a } as never, { streaks: t, noise: t }, weather()))).toBeLessThanOrEqual(4);
  });
  it('are counted: eleven small ones are eleven', () => {
    const mat = new THREE.MeshStandardNodeMaterial();
    mat.colorNode = Array.from({ length: 11 }, (_, i) => uniformArray([i, i + 1]).element(uv().x.toInt()) as unknown as { add: (x: unknown) => never }).reduce((m, x) => m.add(x)) as never;
    expect(tables(mat)).toBe(11);
  });
});

describe('layers', () => {
  const step = (size: number, fill: number): { data: Uint8Array } => ({ data: new Uint8Array(size).fill(fill) });
  it('go to their own place at every sharpness and leave the others alone', () => {
    const into = [step(24, 0), step(6, 0)];
    place(into, [step(8, 5), step(2, 6)], 1);
    expect([...into[0].data]).toEqual([...Array(8).fill(0), ...Array(8).fill(5), ...Array(8).fill(0)]);
    expect([...into[1].data]).toEqual([0, 0, 6, 6, 0, 0]);
  });
  it('refuse a picture that is not there to be written', () => expect(() => place([step(16, 0)], [step(8, 1)], 2)).toThrow('does not fit'));
});

describe('judges of surfaces', () => {
  const key = { 1: { thing: 'tile-white.1', left: 'today', right: 'new' }, 2: { thing: 'tile-white.1', left: 'flat', right: 'new' } };
  it('are read back to the side they chose', () => expect(choices([{ pair: 1, better: 'right' }, { pair: 2, better: 'right' }], key)).toEqual({ chosen: { 'tile-white.1': 'new' } }));
  it('are not used once they prefer a wall of one flat colour', () => expect(choices([{ pair: 1, better: 'right' }, { pair: 2, better: 'left' }], key).refused).toContain('flat colour'));
  it('are not used when they leave one out', () => expect(choices([{ pair: 2, better: 'right' }], key).refused).toContain('no answer'));
});
