import { describe, expect, it, vi } from 'vitest';
import type { BufferGeometry } from 'three';
import { CREW, HO, SERGEANT } from '../../src/foes/clips/crew';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { packed, wearUniform } from '../../src/town/packed';
import { tailor } from '../../src/town/tailor';
import { cutUniform } from '../../src/town/uniform';
import * as shared from '../../src/town/shared';
import { orderOf, partsOf, readyParts } from '../../src/yard/parts';

function equal(a: BufferGeometry, b: BufferGeometry) {
  expect(Object.keys(b.attributes)).toEqual(Object.keys(a.attributes));
  expect(b.index!.array.every((x, i) => x === a.index!.array[i])).toBe(true);
  expect(b.index!.count).toBe(a.index!.count);
  for (const k of Object.keys(a.attributes)) {
    const left = a.attributes[k].array, right = b.attributes[k].array;
    expect(right.length).toBe(left.length);
    expect(right.every((x, i) => Object.is(x, left[i])), k).toBe(true);
  }
}

describe('A guard dressed with his head', () => {
  for (const role of [HO, CREW[0], SERGEANT]) it('preserves every vertex and joint for ' + role.seed, () => {
    const order = orderOf(role, 'npc'), outfit = role.outfit, fingers = role === HO;
    const cut = cutUniform(structuredClone(order))!;
    const given = packed(tailor(order), cut);
    const transfer = [cut.cut, cut.plates].flatMap(g => Object.values(g).map(a => a.buffer));
    const parts = structuredClone(given, { transfer });
    expect(transfer.every(a => a.byteLength === 0)).toBe(true);
    const joints = parts.uniform!.plates.si.slice();
    expect(parts.uniform!.cut.pos.length).toBeGreaterThan(3_000);
    const baseline = create(role.params, role.seed, 'npc', { outfit, fingers });
    const prepared = create(role.params, role.seed, 'npc', {
      outfit, fingers, uniform: w => wearUniform(w, parts, order.outfit),
    });
    expect(parts.uniform!.plates.si.every((x, i) => x === joints[i])).toBe(true);
    expect(prepared.meshes.length).toBe(baseline.meshes.length);
    for (const [i, obj] of prepared.meshes.entries()) {
      const a = obj as { geometry?: BufferGeometry };
      const b = baseline.meshes[i] as { geometry?: BufferGeometry };
      if (a.geometry) equal(a.geometry, b.geometry!);
    }
  });
  it('warms one jacket and unpacks one head per real wearer', async () => {
    const role = CREW[1], order = orderOf(role, 'npc');
    const answer = packed(tailor(order), cutUniform(order));
    answer.face = { width: 4, height: 4 } as ImageBitmap;
    let asks = 0;
    class Worker {
      onmessage?: (e: unknown) => void;
      postMessage() { asks++; this.onmessage?.({ data: answer }); }
      terminate() {}
    }
    const heads = vi.spyOn(shared, 'headOf');
    try {
      vi.useFakeTimers();
      vi.stubGlobal('Worker', Worker);
      vi.stubGlobal('OffscreenCanvas', class {});
      readyParts(role);
      readyParts(role);
      const a = (await partsOf(role))!;
      expect(asks).toBe(1);
      expect(heads).toHaveBeenCalledTimes(1);
      expect(a.uniform).toBeDefined();
      create(role.params, role.seed, 'npc', { ...a, outfit: role.outfit });
      const b = (await partsOf(role))!;
      expect(asks).toBe(1);
      expect(heads).toHaveBeenCalledTimes(2);
      expect(b.uniform).toBeDefined();
      vi.advanceTimersByTime(15_001);
      expect((await partsOf(role))!.uniform).toBeUndefined();
      expect(asks).toBe(1);
      expect(b.head.geo).not.toBe(a.head.geo);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
      heads.mockRestore();
    }
  });
  it('leaves the rest of the city on its own tailor', () => {
    expect(cutUniform(orderOf(HIM, 'hero'))).toBeUndefined();
    expect(cutUniform(orderOf(HO, 'heroPhone'))).toBeUndefined();
    const changed = { ...HO, outfit: { ...HO.outfit, trousers: SERGEANT.outfit.coat.col } };
    expect(orderOf(changed, 'npc').key).not.toBe(orderOf(HO, 'npc').key);
  });
});
