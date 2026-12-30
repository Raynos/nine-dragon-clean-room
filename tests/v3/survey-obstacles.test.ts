// Trace the actual painted triangles from the same approach that struck
// the invisible obstacle. Catch a regression even if the sample count
// falls below the reporting limit in tests/zone/bounds.test.ts.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Ray, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { landings, lanyards } from '../../src/districts/black-streets/lanyard';
import { solidsOf } from '../../src/districts/black-streets/street';
import { city, EDGE, FLOOR } from '../../src/districts/black-streets/where';
import { stood as boat, weightRack } from '../../src/districts/boat-yards/shapes';
import { fireScreen, screen } from '../../src/districts/foundry-stair/screen';
import { also as sail, spar } from '../../src/districts/sail-yard/make';
import { clinker } from '../../src/districts/slag-heap/yard';
import { stood as heap } from '../../src/districts/slag-heap/shapes';
import { shapes as arch } from '../../src/districts/loop-steps/shapes';
import { shapes as booth } from '../../src/districts/whistle-court/shapes';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { builtCity, type Packed } from '../../src/page/city-file';
import { EVERY, inside, spread } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';

const film = process.env.CITY ?? '.vite/films/' + now.file.split('/').pop()!;
function painted(draw: (s: Shape) => void, s = new Shape()) {
  draw(s);
  const g = s.build(), v = g.getAttribute('position'), idx = g.index!;
  const at = (i: number) => new Vector3(v.getX(i), v.getY(i), v.getZ(i));
  const points = Array.from({ length: v.count }, (_, i) => at(i));
  const triangles = Array.from({ length: idx.count / 3 }, (_, i) => [0, 1, 2].map(j => points[idx.getX(3 * i + j)]!) as [Vector3, Vector3, Vector3]);
  g.dispose();
  return { points, hit(from: V3, to: V3) {
    const a = new Vector3(...from), b = new Vector3(...to), ray = new Ray(a, b.clone().sub(a).normalize());
    let near = Infinity;
    for (const [u, v, w] of triangles) {
      const q = ray.intersectTriangle(u, v, w, true, new Vector3());
      if (q) near = Math.min(near, a.distanceTo(q));
    }
    return near - a.distanceTo(b);
  } };
}
function face(x: number, z: number, angle: number) {
  const a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return {
    at: (u: number, y: number, d: number): V3 => [x + c * u + s * d, y, z - s * u + c * d],
    local: (v: Vector3) => ({ u: (v.x - x) * c - (v.z - z) * s, out: (v.x - x) * s + (v.z - z) * c }),
  };
}
test.runIf(existsSync(film))('the wall beside Tin is the hidden city piece, in one stair cover', () => {
  const packed = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  undress(packed);
  // Doorways split earlier walls, shifting every subsequent array index.
  // The owning house and the surveyed centre survive those cuts.
  const { x, y, z, across, depth, high, turn } = screen;
  const found = builtCity(packed, places as never).geo.solids.filter(b =>
    b.of === screen.group && b.tone === 'wall' && b.x === x && b.y === y && b.z === z);
  expect(found).toHaveLength(1);
  const b = found[0]!;
  expect(b).toMatchObject({ x, y, z, hx: depth, hz: across, hy: high });
  expect(Math.atan2(b.rot!.y, b.rot!.w) * 360 / Math.PI).toBeCloseTo(turn - 90, 5);
  expect(EVERY.filter(c => c.covers?.some(cover => inside(spread(b), cover))).map(c => c.id)).toEqual(['foundry-stair']);
}, 20000);

test.each([true, false])('the stair return stays entirely on the old wall and meets both approaches, phone %s', phone => {
  const { x, y, z, across, depth, high, turn } = screen;
  const wall = painted(s => fireScreen(s, phone)), { at, local } = face(x, z, turn);
  expect(Math.abs(wall.hit([-197.5, 64.5, 194.5], [-196.109188, 64.5, 193.109188]))).toBeLessThan(.16);
  for (const p of wall.points) {
    const { u, out } = local(p);
    if (Math.abs(u) > across + .0001 || Math.abs(p.y - y) > high + .0001 || Math.abs(out) > depth + .0001)
      throw Error('Outside return at ' + JSON.stringify(p));
  }
  for (const e of [-1, 1]) for (const h of [64.22, 64.5, 65.53, 67.8, 69.6, 72.7, 77.87, 79.299]) {
    for (let n = -3.25; n <= 3.25; n += .5)
      expect(Math.abs(wall.hit(at(n, h, e * 1.37), at(n, h, e * depth)))).toBeLessThan(.09);
    expect(Math.abs(wall.hit(at(4 * e, h, 0), at(across * e, h, 0)))).toBeLessThan(.004);
  }
});

test.runIf(existsSync(film))('the upper Nest brackets meet the existing slabs at the 3 cm guard overlap', () => {
  const packed = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  undress(packed);
  const all = builtCity(packed, places as never).geo.solids;
  for (const y of landings) {
    const found = all.filter(b => b.of === '1675' && b.tone === 'floor' &&
      b.x === -53.655 && b.z === 140.162 && Math.abs(b.y-y) < 1);
    expect(found).toHaveLength(1);
    const slab = found[0]!;
    expect(slab).toMatchObject({ hx: 2, hy: .3, hz: 2.6 });
    const yaw = 2 * Math.atan2(slab.rot!.y, slab.rot!.w);
    const inside = (d: number) => {
      const [x, h, z] = city(11, 3, EDGE + d, y - FLOOR - .26);
      const u = (x - slab.x) * Math.cos(yaw) - (z - slab.z) * Math.sin(yaw);
      const v = (x - slab.x) * Math.sin(yaw) + (z - slab.z) * Math.cos(yaw);
      return Math.abs(u) < slab.hx && Math.abs(v) < slab.hz && Math.abs(h - slab.y) < slab.hy;
    };
    expect(slab.y + slab.hy).toBeCloseTo(y);
    expect(inside(-.027)).toBe(true);
    expect(inside(.027)).toBe(false);
  }
}, 20000);

test.each([false, true])('the Nest safety lines are inside the old guard on both upper streets, phone %s', phone => {
  const g = solidsOf().ground.find(b => Math.abs(b.x + 57.548777) < .00001 && b.hy === 11)!;
  expect(g.y).toBe(29);
  const { local, at } = face(g.x, g.z, -16.68);
  const line = painted(s => lanyards(s, phone));
  // This is the exact obstructed line from the district safety survey.
  expect(Math.abs(line.hit([-54, 32.5, 136], [-56.27954, 32.5, 138.27954]))).toBeLessThan(.054);
  for (const p of line.points) {
    const { u, out } = local(p), height = p.y - (p.y < 36 ? 32 : 39);
    if (height < 0) continue; // plates below the paving
    if (u > g.hx + .0001 || u < 1.05 || Math.abs(out) > g.hz + .0001 || p.y > g.y + g.hy)
      throw Error('Outside guard at ' + JSON.stringify(p));
  }
  for (const y of landings) for (const e of [-1, 1]) for (const h of [.5, .887]) {
    for (const u of [1.173, 1.31, 1.613])
      expect(Math.abs(line.hit(at(u, y + h, e * 1.35), at(u, y + h, e * g.hz)))).toBeLessThan(.034);
    expect(line.hit(at(0, y + h, 1), at(0, y + h, 0))).toBe(Infinity);
  }
});

test('both ends, toe, tray and three trestles stay over the mast body', () => {
  const body = sail().find(b => Math.abs(b.x - 16.1) < .01 && Math.abs(b.z + 171.05) < .01)!;
  const turn = 2 * Math.atan2(body.rot!.y, body.rot!.w) * 180 / Math.PI;
  const mast = painted(spar), { at } = face(body.x, body.z, turn);
  expect(Math.abs(mast.hit([19.5, 64.53, -166.5], [21.43, 64.53, -168.43]))).toBeLessThan(.051);
  for (const e of [-1, 1]) for (const y of [64.14, 64.53]) {
    for (let n = -5.84; n < 5.89; n += .34)
      expect(Math.abs(mast.hit(at(n, y, e), at(n, y, e * body.hz)))).toBeLessThan(.045);
    expect(Math.abs(mast.hit(at(e * 6.45, y, 0), at(e * body.hx, y, 0)))).toBeLessThan(.025);
  }
});
test('the dark corner of the slag rim and the catch under the scale really meet the old bodies', () => {
  const toe = heap().find(b => b.x === -107.8 && b.z === 164.6 && Math.abs(b.hy - .45) < .001 &&
    Math.abs((b.rot?.y ?? 0) - Math.SQRT1_2) < .0001)!;
  const rack = boat().find(b => b.x === -72.7 && b.z === -206.5)!;
  const slag = painted(clinker), scale = painted(weightRack);
  expect(Math.abs(scale.hit([-73, 64.5, -208], [-72.67, 64.5, -207.21]))).toBeLessThan(.037);
  expect(Math.abs(slag.hit([-111, 64.54, 156.5], [-109.77, 64.54, 159.47]))).toBeLessThan(.209);
  for (const [model, body] of [[slag, toe], [scale, rack]] as const) {
    const turn = body.rot ? 2 * Math.atan2(body.rot.y, body.rot.w) * 180 / Math.PI : 0;
    const { local } = face(body.x, body.z, turn);
    for (const p of model.points) {
      const { u, out } = local(p);
      if (Math.abs(u) > body.hx + .0001 || Math.abs(out) > body.hz + .0001 || Math.abs(p.y - body.y) > body.hy + .0001)
        throw Error('Outside ' + body.x + ' at ' + JSON.stringify(p));
    }
  }
});
test.each([true, false])('the larder return and whistle hood meet the old bodies on approach, phone %s', phone => {
  const wall = painted(() => {}, arch({ phone }).look.shapes['loop-steps']!);
  const hood = painted(() => {}, booth({ phone }).look.shapes['whistle-court']!);
  // Trace the surveyed first-hit contacts to their unrounded wall faces.
  // The return is seen at a grazing angle so rounding loses a rib.
  expect(Math.abs(hood.hit([232, 251.55, 146.5], [232, 251.55, 149.56137061]))).toBeLessThan(.08);
  expect(Math.abs(wall.hit([124.5, 232.22, -40.5], [127.34956419, 232.22, -39.3196719]))).toBeLessThan(.08);
  expect(Math.abs(wall.hit([128.5, 231.17, -38.5], [129.44574524, 231.17, -40.78431474]))).toBeLessThan(.08);
});
