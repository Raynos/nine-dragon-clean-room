import { Vector3, type Mesh } from 'three/webgpu';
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

it('returns both edges of each fastening into the sleeve without a gap', () => {
  for (const role of [CREW[0]!, HO, SERGEANT]) {
    const wearer = create(role.params, role.seed, 'npc', { outfit: role.outfit });
    const { rig, body } = wearer, { id, restPos: rest } = rig;
    const gear = (wearer.meshes.find(m => m.name === 'gear') as Mesh).geometry;
    const { mat, skinIndex, position, uv } = gear.attributes;
    for (const side of ['L', 'R'] as const) {
      const fore = id['fore' + side], upper = id['arm' + side];
      const band: number[] = [], high: number[] = [], low: number[] = [];
      for (let i = 0; i < mat.count; i++) {
        const joint = skinIndex.getX(i);
        const strip = joint === upper && mat.getX(i) === MAT.tape && uv.getY(i) < .08;
        if (!strip && (!(joint === fore || joint === id['twist' + side]) || mat.getX(i) !== MAT.wool)) continue;
        const p = new Vector3().fromBufferAttribute(position, i);
        const from = rest[strip ? upper : fore], to = rest[strip ? fore : id['hand' + side]].clone().sub(from);
        const t = (strip ? 0 : 1) + to.dot(p.clone().sub(from)) / to.lengthSq();
        const r = body.limbRing('arm', side, t);
        const v = p.sub(r.c).applyQuaternion(r.q.invert()), d = Math.hypot(v.x, v.z);
        const gap = (d - Math.hypot(v.x * r.rx, v.z * r.rz) / d) / body.s;
        (strip ? band : t < 1.45 ? high : low).push(gap);
      }
      // The flattened cloth lies 4–7 mm off the skin. The outer
      // face clears it and both returns disappear under it.
      for (const gaps of [band, high, low]) {
        gaps.sort((a, b) => a - b);
        expect(gaps.length).toBeGreaterThan(48);
        expect(gaps[gaps.length / 2 - 1]).toBeLessThan(.0041);
        expect(gaps[gaps.length / 2]).toBeGreaterThan(.008);
        expect(gaps.at(-1)).toBeLessThan(.013);
      }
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
