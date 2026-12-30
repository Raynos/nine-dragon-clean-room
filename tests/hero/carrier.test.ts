import type { Mesh } from 'three/webgpu';
import { expect, it } from 'vitest';
import { CREW, HO, SERGEANT } from '../../src/foes/clips/crew';
import { PLATE, STRIP } from '../../src/hero/carrier';
import { MAT } from '../../src/hero/geo';
import { create } from '../../src/hero/hero';
import { detailTextures, LAYER } from '../../src/hero/textures';

it('fits each carrier, sleeve and reflective band into its own part of the shared sheet', () => {
  for (const role of [CREW[0]!, HO, SERGEANT]) {
    const wearer = create(role.params, role.seed, 'npc', { outfit: role.outfit });
    const gear = (wearer.meshes.find(m => m.name === 'gear') as Mesh).geometry;
    const mat = gear.getAttribute('mat'), uv = gear.getAttribute('uv');
    const plates: number[] = [], tape: number[] = [];
    for (let i = 0; i < mat.count; i++) {
      if (mat.getX(i) === MAT.plate) plates.push(uv.getY(i));
      if (mat.getX(i) === MAT.tape) tape.push(uv.getY(i));
    }
    for (const [vs, range] of [[plates, PLATE], [tape, STRIP]] as const) {
      expect(vs.length).toBeGreaterThan(100);
      expect(Math.max(...vs)).toBeCloseTo(range.mid + range.half, 5);
      expect(Math.min(...vs)).toBeCloseTo(range.mid - range.half, 5);
    }
  }
});

it('keeps a dark bound edge beside the bright field of the tape, with relief on the plate', () => {
  const image = detailTextures().image;
  const at = (x: number, y: number, c: number) => image.data![4 * ((LAYER.carrier * 256 + y) * 256 + x) + c]!;
  expect(at(128, 32, 3)).toBeGreaterThan(at(128, 8, 3) + 60);
  const lip = Array.from({ length: 48 }, (_, y) => at(142, 103 + y, 1));
  expect(Math.max(...lip) - Math.min(...lip)).toBeGreaterThan(65);
});
