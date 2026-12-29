import { Matrix4, Scene } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { carry } from '../../src/crowd/poses';
import { cooling, DECK, HOUSE, TURN } from '../../src/districts/yard-stair/cooling';
import { BED, STOP, workshops } from '../../src/districts/yard-stair/return';
import { ColdShift, MARK, fittings, onShift } from '../../src/districts/yard-stair/shift';
import { GROUND, SHOPS } from '../../src/districts/yard-stair/where';
import { Animator } from '../../src/hero/anim/animator';
import { resolveParams } from '../../src/hero/params';
import { buildRig, sockets } from '../../src/hero/skeleton';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { Doll } from '../../src/town/jobs';
import { guestsIn } from '../../src/zone/people';

const fixed = new Shape(), floor = new Shape();
cooling(fixed, floor);

// Cast through actual built triangles in the low house's own axes.
const toHouse = ([x, y, z]: V3): V3 => {
  const c = Math.cos(TURN * Math.PI / 180), s = Math.sin(TURN * Math.PI / 180);
  return [(x - HOUSE[0]) * c - (z - HOUSE[2]) * s, y - HOUSE[1], (x - HOUSE[0]) * s + (z - HOUSE[2]) * c];
};
function crossings(shape: Shape, down: boolean): (x: number, y: number) => number[] {
  const triangles: [V3, V3, V3][] = [];
  const frame = (point: V3): V3 => { const [x, y, z] = toHouse(point); return down ? [x, z, y] : [x, y, z]; };
  shape.each((a, b, c) => triangles.push([frame(a), frame(b), frame(c)]));
  return (x, y) => {
    const hits: number[] = [];
    for (const [a, b, c] of triangles) {
      const d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(d) < 1e-8) continue;
      const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d;
      const v = ((y - a[1]) * (b[0] - a[0]) - (x - a[0]) * (b[1] - a[1])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) hits.push(a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
    }
    return hits;
  };
}

it('closes the 102 mm daylight gap across both 8.41 m panels of 19451', () => {
  const cast = crossings(fixed, false);
  for (let i = -16; i <= 16; i++) for (const h of [.025, .097, .128]) {
    const hit = cast(i * .26, h);
    for (const k of [-1, 1]) expect(hit.some(z => k * z > 4.4 && k * z < 4.71)).toBe(true);
  }
});

it('keeps the drying sill over the lane and the running plates underfoot', () => {
  const solid = crossings(fixed, true), pavement = crossings(floor, true);
  expect(Math.min(...solid(1.37, 5.056))).toBeCloseTo(2.4);
  expect(solid(1.37, 5.056)).toContainEqual(expect.closeTo(DECK));
  for (const k of [-1, 1]) for (const v of [5.6, 12.7, 20.9, 24.25]) {
    const base = pavement(.94 * k, v)[0]!;
    expect(base).toBeCloseTo(BED, 5);
    const y = Math.max(...solid(.94 * k, v).filter(y => y < 2.39));
    expect(y - base).toBeGreaterThanOrEqual(.0119);
    expect(y - base).toBeLessThan(.0201);
  }
  expect(solid(0, STOP)).toContainEqual(expect.closeTo(BED + .013, 4));
  expect(fixed.lamps).toHaveLength(0);
  expect(floor.lamps).toHaveLength(0);
});

it('seats all four plants on the 65 m plates and keeps the workshop rooms free', () => {
  const parts = new Shape(), supports = new Set<number>();
  workshops(parts);
  let leak = 0;
  parts.each((...corners) => {
    for (const [x, y, z] of corners) {
      if (y >= 73.6) continue;
      const inside = SHOPS.slice(0, 4).some((shop, i) => {
        const a = shop.turn * Math.PI / 180;
        const u = (x - shop.x) * Math.cos(a) - (z - shop.z) * Math.sin(a);
        const v = (x - shop.x) * Math.sin(a) + (z - shop.z) * Math.cos(a);
        if (Math.abs(u) > 3.72 || v < -3.21 || v > .25) return false;
        if (Math.abs(y - 65) < .001 && Math.abs(u) < 2.2) supports.add(i);
        return true;
      });
      if (!inside) leak++;
    }
  });
  expect(leak).toBe(0);
  expect(supports.size).toBe(4);
});

it('works an empty rack, accepts a running crossing, and releases without a timer or reward', () => {
  const q = new ColdShift(), pass = { x: MARK.x + 1.5, y: GROUND, z: MARK.z };
  let check = 0;
  for (let i = 0; i < 840; i++) {
    q.tick(1 / 60, 18.5, i < 600 ? pass : MARK, i < 600);
    check = Math.max(check, q.fit);
  }
  expect(check).toBeGreaterThan(.3);
  expect(check).toBeLessThan(.6);
  expect(q.signal).toBe(0);
  for (let i = 0; i < 120; i++) q.tick(1 / 60, 18.5, { ...MARK, y: GROUND + 1 }, true);
  expect(q.signal).toBe(0);
  q.start(18.5); // a crossing clear of the next empty-rack inspection
  for (let i = 0; i < 80; i++) q.tick(1 / 60, 18.5, i < 10 ? MARK : pass, true);
  expect(q.signal).toBe(1);
  expect(q.seam).toBe(0);
  for (let i = 0; i < 140; i++) q.tick(1 / 60, 18.5, pass, true);
  expect(q.signal).toBe(0);
  expect(q.seam).toBeGreaterThan(.9);
});

it('draws finite moving parts, shutters after 22 and spins down to rest', () => {
  const q = new ColdShift(), parts = fittings(q), m = new Matrix4();
  const tris = parts.reduce((a, p) => a + p.shape.triangles, 0);
  console.log({ cold: fixed.triangles, floor: floor.triangles, movers: parts.length, moving: tris });
  expect(parts).toHaveLength(5);
  expect(tris).toBeLessThan(950);
  expect(fixed.triangles + floor.triangles).toBeLessThan(18000);
  q.start(5);
  expect(q.present).toBe(false);
  for (let i = 0; i < 160; i++) {
    q.tick(1 / 30, i < 80 ? 6 : 22, MARK, true);
    if (i === 79) expect(q.present).toBe(true);
    for (const p of parts) {
      p.at(i / 30, m);
      expect(m.elements.every(Number.isFinite)).toBe(true);
      expect(m.determinant()).toBeGreaterThan(0);
      expect(p.shape.lamps).toHaveLength(0);
    }
  }
  const resting = q.turn;
  q.tick(.05, 2, MARK, true);
  expect(q.turn).toBe(resting);
  expect(q.present).toBe(false);
  expect(q.seam).toBe(0);
});

it('brings the travelling jacket to the axle and drops the light entirely below the floor', () => {
  const shift = new ColdShift(), pieces = fittings(shift);
  const offset = (i: number): V3 => {
    const m = new Matrix4();
    pieces[i]!.at(0, m);
    return toHouse([m.elements[12], m.elements[13], m.elements[14]]);
  };
  const axle = offset(0), counterweight = offset(3);
  expect(offset(1)[0] - axle[0]).toBeCloseTo(.91, 5);
  expect(offset(4)[1]).toBeGreaterThan(BED);
  for (let i = 0; i < 90; i++) shift.tick(1 / 60, 18, MARK, true);
  expect(offset(0)).toEqual(axle);
  expect(offset(1)).toEqual(axle);
  // The blind lifts a final 6 cm as the counterweight falls. Its edge
  // clears the signal hand seen from the mark, even at full reach.
  const blind = new Matrix4();
  pieces[2]!.at(0, blind);
  expect(offset(2)[1] - 1.73 * blind.elements[5] - DECK).toBeGreaterThan(1.65);
  expect(offset(3)[1]).toBeLessThan(counterweight[1]);
  expect(offset(3)[1]).toBeGreaterThan(2.4);
  expect(offset(4)[1] + .234).toBeLessThan(0);
});

it('keeps both feet planted as the hand rises, and retires both jobs exactly once per visit', () => {
  const scene = new Scene(), tick = vi.fn(), stop = vi.fn(), shift = new ColdShift();
  const params = resolveParams({ height: 1.68, sex: 0, age: 40 } as Parameters<typeof resolveParams>[0], 5);
  const rig = buildRig(params, .02, false), anim = new Animator(rig, sockets(rig), 5, 1), doll = new Doll(rig);
  const zero = { x: 0, y: 0, z: 0 };
  anim.update(1 / 30, { pos: zero, facing: 0, vel: zero, grounded: true, mode: 'move' }, null);
  for (let i = 1; i <= 3; i++) {
    let hour = 1;
    const work = onShift(shift, { scene, told: { hour: () => hour }, hero: { pos: MARK, grounded: true } }, { tick, stop });
    const [g] = guestsIn(scene);
    expect(g!.now(0)).toHaveLength(0);
    hour = 7;
    const hands: number[] = [];
    for (let n = 0; n < 90; n++) {
      work.tick!(1 / 30);
      const person = g!.now(0)[0];
      if (!person || typeof person.pose !== 'function') continue;
      expect(person.pos.y).toBeCloseTo(GROUND + DECK, 4);
      doll.set(anim.S.localQ, anim.S.hipsPos);
      doll.solve();
      const right = doll.wp[rig.id.footR!]!.clone(), left = doll.wp[rig.id.footL!]!.clone();
      carry(doll, .4, n / 30, person.pose);
      doll.solve();
      person.pose(doll, n / 30);
      doll.solve();
      expect(doll.wp[rig.id.footR!]!.distanceTo(right)).toBeLessThan(.001);
      expect(doll.wp[rig.id.footL!]!.distanceTo(left)).toBeLessThan(.001);
      hands.push(doll.wp[rig.id.handR!]!.y);
    }
    expect(Math.max(...hands) - Math.min(...hands)).toBeGreaterThan(.35);
    work.stop(); work.stop(); work.tick!(1 / 30);
    expect([...guestsIn(scene)]).toHaveLength(0);
    expect(tick).toHaveBeenCalledTimes(i * 90);
    expect(stop).toHaveBeenCalledTimes(i);
  }
});
