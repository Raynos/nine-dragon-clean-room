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

it('reads the crew role in the same direction from ahead and behind, leaving the arm bands reflective', () => {
  for (const role of [CREW[0]!, HO, SERGEANT]) {
    const wearer = create(role.params, role.seed, 'npc', { outfit: role.outfit });
    const g = (wearer.meshes.find(m => m.name === 'gear') as Mesh).geometry;
    const mat = g.getAttribute('mat'), uv = g.getAttribute('uv'), pos = g.getAttribute('position');
    let arms = 0, front = 0, back = 0;
    const middle = role === SERGEANT ? 1 : .5;
    for (let i = 0; i < mat.count; i++) {
      if (mat.getX(i) !== MAT.tape) continue;
      if (uv.getY(i) < .08) { arms++; continue; }
      const u = uv.getX(i) - middle, x = pos.getX(i), z = pos.getZ(i);
      expect(Math.abs(u)).toBeLessThan(.24);
      if (Math.abs(x) < .03) continue;
      expect(Math.sign(u)).toBe(Math.sign(x * z));
      if (z > 0) front++; else back++;
    }
    expect(arms).toBeGreaterThan(90);
    expect(Math.min(front, back)).toBeGreaterThan(16);
  }
});

it('has dark ink within bright tape and a distinct mark for the sergeant', () => {
  const { data } = detailTextures().image;
  const ink = (x: number, y: number) => data![4 * ((LAYER.carrier * 256 + y) * 256 + x % 256) + 3]! < 58;
  let watch = 0, officer = 0, difference = 0;
  for (let j = 30; j < 51; j++) for (let i = -32; i <= 32; i++) {
    const a = ink(i + 128, j), b = ink(i + 256, j);
    if (a) watch++;
    if (b) officer++;
    if (a !== b) difference++;
  }
  expect(watch).toBeGreaterThan(240);
  expect(officer).toBeGreaterThan(360);
  expect(difference).toBeGreaterThan(360);
});
