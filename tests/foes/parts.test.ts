// A head made beforehand in a worker (src/yard/parts.ts) is the one create() would have made.
import { describe, expect, it } from 'vitest';
import { CREW, HO } from '../../src/foes/clips/crew';
import { Few } from '../../src/faces/few';
import { LEAST, TURNS } from '../../src/faces/own';
import { create, type Hero } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import type { Tier } from '../../src/hero/params';
import { headOf } from '../../src/town/shared';
import { tailor } from '../../src/town/tailor';
import { Tailoring } from '../../src/town/tailoring';
import { large, orderOf, partsOf, small, type Whose } from '../../src/yard/parts';
import * as THREE from 'three/webgpu';

const meshes = (h: Hero): [string, number[]][] => (h.meshes as THREE.Mesh[]).filter((m) => m.name === 'head' || m.name === 'eyeShade').map((m) => [m.name, Array.from(m.geometry.attributes.position.array as Float32Array)]);

describe('a head made beforehand', () => {
  it('selects skin by age and sex under the helmet and leaves covered heads alone', () => {
    const tiles = CREW.map(who => orderOf(who, 'npc').complexion);
    expect(tiles).toEqual([1, 0, 3, 6, 3]);
    expect(orderOf(HO, 'npc', true).complexion).toBeUndefined();
    expect(orderOf(HIM, 'hero').complexion).toBeUndefined();
  });
  it.each<[string, Whose, Tier]>([['a guard', CREW[0], 'npc'], ['Ho', HO, 'npc'], ['the hero', HIM, 'heroPhone']])('of %s is the one the body would have made', (_n, who, tier) => {
    // (what crosses to a worker is a copy without functions)
    const m = structuredClone(tailor(structuredClone(orderOf(who, tier)))), own = create(who.params, who.seed, tier, { outfit: who.outfit }), given = create(who.params, who.seed, tier, { outfit: who.outfit, head: headOf(m), face: new THREE.Texture() });
    expect(given.marks?.lidClose).toBe(own.marks?.lidClose); expect(given.marks?.thin).toBe(own.marks?.thin);
    const a = meshes(given).find(([n]) => n === 'head')!, b = meshes(own).find(([n]) => n === 'head')!;
    expect(a[1].length).toBeGreaterThan(1000); expect(a[1]).toEqual(b[1]);
  });
  it("the hero's is his own, and no townsman's with his numbers", () => {
    const o = orderOf(HIM, 'heroPhone'); expect(o.courier).toBe(true); expect(tailor({ ...o, courier: false }).head.geo.pos).not.toEqual(tailor(o).head.geo.pos);
  });
  it('waits as numbers of four bytes, and comes out as lists again: the same ones, but for what the chip rounds away as well', () => {
    const g = { pos: [0.1, -1.75, 3], idx: [0, 70000, 2], si: [] as number[] }, kept = small(g), back = large(kept);
    expect(kept.idx).toBeInstanceOf(Int32Array); expect(kept.pos).toBeInstanceOf(Float32Array); expect(Array.isArray(back.pos)).toBe(true);
    expect(back.idx).toEqual(g.idx); expect(back.si).toEqual([]); expect(back.pos).toEqual(g.pos.map(Math.fround)); back.pos.push(1); expect(kept.pos.length).toBe(3);
  });
  it('without a worker there are none, and the body makes its own', async () => { expect(await partsOf(CREW[0])).toBeUndefined(); });
  it('can hand over all the buffers of a cached head without changing street orders', async () => {
    const t = new Tailoring(), order = orderOf(CREW[0], 'npc');
    const raw = await t.make(order), cached = await t.make(order, true);
    expect(Array.isArray(raw.head.geo.pos)).toBe(true);
    expect(cached.head.geo.pos).toBeInstanceOf(Float32Array);
    const transfer = [cached.head.geo, cached.head.shade].flatMap(g => g ? Object.values(g).map(v => v.buffer) : []);
    const received = structuredClone(cached, { transfer });
    expect(cached.head.geo.pos.byteLength).toBe(0);
    expect(received.head.geo).toEqual(small(raw.head.geo));
    expect(received.head.shade).toEqual(raw.head.shade && small(raw.head.shade));
  });
  it('transfers only the points of a face that move and reconstructs all their deltas', async () => {
    const t = new Tailoring(), order = orderOf(HIM, 'heroPhone');
    const raw = (await t.make(order)).head, compact = (await t.make(order, true)).head;
    const dense = [...raw.morphs, ...raw.normals!], sparse = [...compact.morphs, ...compact.normals!];
    const transfer = sparse.flatMap(move => [move.at.buffer, move.by.buffer]);
    expect(transfer.reduce((sum, b) => sum + b.byteLength, 0)).toBeLessThan(dense.reduce((sum, a) => sum + a.byteLength, 0) / 2);
    const received = structuredClone(sparse, { transfer });
    expect(received.length).toBe(dense.length);
    const read = (m: Few) => {
      const out: number[] = [];
      m.each((i, x, y, z) => out.push(i, x, y, z));
      return out;
    };
    received.forEach((move, k) => {
      const expected = new Few(dense[k]!, k < raw.morphs.length ? LEAST : TURNS), actual = new Few(move);
      expect(actual.count).toBe(expected.count);
      expect(read(actual)).toEqual(read(expected));
    });
  });
  it('restores independent writable geometry for two wearers of a cached head', () => {
    const { head } = tailor(orderOf(CREW[0], 'npc')), cut = small(head.geo);
    const a = large(cut), b = large(cut);
    for (const k of Object.keys(b) as (keyof typeof b)[]) {
      a[k][0] = -1e6;
      a[k].push(0);
      expect(Array.isArray(b[k])).toBe(true);
      expect(b[k]).toEqual(head.geo[k].map(Math.fround));
    }
  });
});
