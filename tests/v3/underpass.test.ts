// The stair, gallery and old flights use independent moving reference frames.
// Inspect the production geometry in those frames before and after the break.
import { Matrix4 } from 'three/webgpu';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { open } from '../../src/kit/bout';
import { bouts, type House, LEANS } from '../../src/kit/bouts/house';
import { heroRides } from '../../src/kit/riders';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { EAST, FALLEN } from '../../src/look/terrace/city';
import { M } from '../../src/metrics';
import { dress, worn } from '../../src/one/m6/dress';
import { POCKET } from '../../src/one/m6/fall';
import { fallen } from '../../src/one/m6/ground';
import { court } from '../../src/one/m6/underpass';

let h: House;
type Mover = ReturnType<typeof dress>['movers'][number];
const position = (m: Mover) => {
  const mat = new Matrix4();
  m.at(0, mat);
  const [x, y, z] = mat.elements.slice(12);
  return { x, y, z };
};
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const at = (all: Mover[], p: Vec) => all.filter(m => distance(position(m), p) < 0.0001);
function points(s: Shape, visit: (p: V3) => void) {
  s.each((a, b, c) => { visit(a); visit(b); visit(c); });
}

beforeEach(async () => {
  h = bouts[0].begin(await open(bouts[0]));
  worn.by = h;
});
afterEach(() => { worn.by = null; h.s.fight.phys.world.free(); });

it('carries the fixed rescue bay over the way out and leaves the pass open', async () => {
  const place = await fallen(), floor = place.look!.shapes.ground!;
  const { at } = POCKET;
  let beam = false, sill = false, obstruction = false;
  points(floor, ([x, y, z]) => {
    if (x >= 12.4 && x <= 16 && z > 22 && z < 31) {
      if (y > .03 && y < 3) obstruction = true;
      if (y > .021 && y < .027) sill = true;
    }
    if (x > at.x && x < at.x + POCKET.deep && Math.abs(z - at.z) < 1.2 && y < at.y - .3 && y > at.y - 1) beam = true;
  });
  expect({ beam, sill, obstruction }).toEqual({ beam: true, sill: true, obstruction: false });
});

it('seats both tank plinths on the existing low roof opposite the turn', async () => {
  const floor = (await fallen()).look!.shapes.ground!;
  // This part of the terrace is drawn by the surrounding city with y offset 50.
  const [cx, cy, cz, w, h, d] = FALLEN.find(([x, , z]) => x === 24 && z === 6.49)!;
  const y = 50 + cy + h / 2;
  for (const mid of [6.84, 10.23]) {
    const feet = new Set<string>();
    floor.each((a, b, c) => {
      const [x, , z] = a, bottom = Math.min(a[1], b[1], c[1]), top = Math.max(a[1], b[1], c[1]);
      if (Math.abs(z - mid) > 1.1 || x < 16.4 || x > 19.4 || Math.abs(bottom - y) > .04 || top - y < .16) return;
      expect(Math.abs(x - cx)).toBeLessThan(w / 2);
      expect(Math.abs(z - cz)).toBeLessThan(d / 2);
      feet.add(`${x > 18.21},${z > mid}`);
    });
    expect(feet.size).toBe(4);
  }
});

it('supports the four eastern houses over open air only when they are drawn', () => {
  for (const east of [[], EAST]) {
    const s = new Shape();
    court(s, POCKET, east);
    console.log({ easternHouses: !!east.length, courtTriangles: s.triangles });
    const ends = EAST.filter(([x, , z]) => z > x / 2);
    expect(ends).toHaveLength(4);
    for (const [cx, cy, cz, width, h, depth] of ends) {
      let low = Infinity, high = -Infinity;
      points(s, ([x, y, z]) => {
        // Include the lip of the load-bearing slab around the house.
        if (Math.hypot(x - cx, z - cz) > Math.hypot(width, depth) / 2 + .3) return;
        low = Math.min(low, y); high = Math.max(high, y);
      });
      if (east.length) {
        expect(low).toBeLessThan(-127);
        expect(high).toBeCloseTo(50 + cy - h / 2, 1);
      } else expect(high).toBe(-Infinity);
    }
  }
});

it('returns the wash yard around the western stair tower without raising the roof', () => {
  const s = new Shape();
  court(s, POCKET, []);
  const [cx, , cz, width, , depth, turn] = FALLEN.find(([x, , z]) => x === -18.58 && z === -1.43)!;
  const t = (turn + 180) * Math.PI / 180;
  const faces = new Set<number>(), sides = new Set<number>();
  let rim = -Infinity;
  points(s, ([x, y, z]) => {
    const u = (x - cx) * Math.cos(t) - (z - cz) * Math.sin(t);
    const v = (x - cx) * Math.sin(t) + (z - cz) * Math.cos(t);
    if (y > 0 && y < 30) {
      if (v > depth / 2 + .03 && v < depth / 2 + .2 && Math.abs(u) < width / 2) faces.add(Math.floor(y / 3));
      if (u < -width / 2 - .03 && u > -width / 2 - .2 && Math.abs(v) < depth / 2) sides.add(Math.floor(y / 3));
    }
    if (x < -7 && x > -26 && z >= 9 && z <= 36) rim = Math.max(rim, y);
  });
  expect([faces.size, sides.size]).toEqual([10, 10]);
  expect(rim).toBeGreaterThan(.002);
  expect(rim).toBeLessThan(.008);
});

it('hangs each lamp from its own wall or beam, including those over the open stair', () => {
  const { movers } = dress(true);
  // The gallery wall and its roof begin at the same place. Pull them apart
  // before counting so the wrong moving support cannot also pass the test.
  h.apart.shears('upper', 1, 0);
  for (let t = 0; t < 1; t += M.tick) h.apart.moves([]);
  expect(h.apart.section('upper').off.x).toBeGreaterThan(1);
  const missing = [];
  for (const lamp of h.lamps.filter(l => ['stair', 'upper', 'old'].includes(l.section))) {
    const { section, at: p } = lamp;
    let nearest = Infinity;
    const origin = h.apart.section(section).world({ x: 0, y: 0, z: 0 });
    for (const m of at(movers, origin))
      points(m.shape, ([x, y, z]) => { nearest = Math.min(nearest, distance(p, { x, y, z })); });
    if (nearest > 0.046) missing.push(lamp);
  }
  expect(missing, 'the cap is only 45 mm in radius').toEqual([]);
});

it('keeps the gallery service work shallow for the full run to the jump', () => {
  const { movers } = dress(true), wall = h.apart.section('seam');
  h.apart.shears('upper', 1, 0);
  for (let t = 0; t < 1; t += M.tick) h.apart.moves([]);
  const shapes = at(movers, wall.spec.at).map(m => m.shape);
  const covered = new Set<number>();
  for (const shape of shapes) points(shape, ([x, y, z]) => {
    if (z >= 1.5 && z < 21.5 && y > 0 && y < 2.4 && x > 7.62 && x < 7.75)
      covered.add(Math.floor((z - 1.5) / 2.5));
  });
  expect(covered.size, 'one service run, eight bare bays').toBe(8);
});

it('wears a shallow nosing on each step, including every panel that breaks away', () => {
  for (const real of [true, false]) {
    const { movers } = dress(real);
    console.log({ real, movers: movers.length, triangles: movers.reduce((sum, m) => sum + m.shape.triangles, 0) });
    const bare = [];
    for (const section of ['stair', 'old']) {
      const q = h.apart.section(section);
      for (const p of q.pieces.filter(p => /^d-[io]-|^e\d-s/.test(p.id))) {
        const drawn = at(movers, q.world(p.at));
        expect(drawn, p.id).toHaveLength(1);
        const { hx, hy, hz } = p.spec.box;
        let high = -Infinity, over = -Infinity;
        points(drawn[0].shape, ([x, y, z]) => {
          high = Math.max(high, y - hy);
          over = Math.max(over, Math.abs(x) - hx, Math.abs(z) - hz);
        });
        if (high < 0.001) bare.push(p.id);
        expect(high, p.id).toBeLessThan(0.007);
        expect(over, p.id).toBeLessThan(0.015);
      }
    }
    expect(bare).toEqual([]);
  }
});

it('takes the outside ironwork away panel by panel and keeps the inner flight on the wall', () => {
  const { movers } = dress(true), a = h.apart, section = a.section('stair');
  const pieces = section.pieces.filter(p => /^d-[io]-/.test(p.id)).map(p => ({ p, m: at(movers, section.world(p.at))[0] }));
  const riders = [heroRides(h.s.fight)];
  for (const drop of [1, 2]) {
    a.lean('stair', { drop: drop * 1.6, tilt: LEANS.stair * drop / 2, secs: 3 });
    for (const { p } of pieces) if (p.id.startsWith('d-o-') && Number(p.id.at(-1)) % 2 === drop - 1) a.warn(p.id);
    for (let t = 0; t < 3.1; t += M.tick) {
      a.moves(riders); h.s.fight.phys.step(); a.tick(riders);
    }
    expect(pieces.filter(({ p }) => !p.solid)).toHaveLength(drop * 3);
    for (const { p, m } of pieces) {
      if (p.solid) expect(distance(position(m), section.world(p.at)), p.id).toBeLessThan(0.001);
      else expect(position(m).y, p.id).toBeLessThan(-800);
      let under = false;
      points(m.shape, ([, y]) => { if (y < -p.spec.box.hy - 0.025) under = true; });
      expect(under, p.id + ' has no support').toBe(true);
    }
  }
});
