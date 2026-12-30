import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import type { KiteHand, KitePose } from '../../src/zone/neighbourhood/dragon-gate/silk';
import { KiteFlight } from '../../src/districts/dragon-gate/kite-flight';
import { RIB } from '../../src/move/canopy';

const red = { at: { x: -13.16, y: 252.16, z: 112.19 }, yaw: Math.PI/2 + .045 };
const jade = { at: { ...red.at, z: 113.81 }, yaw: Math.PI/2 - .045 };
const rider = (): KiteHand => ({
  pos: { x: 2.13, y: 252, z: 111.33 }, vel: { x: 0, y: 2, z: 0 },
  open: 1, st: 'glide', facing: Math.PI, grounded: false,
});
function check(p: KitePose) {
  expect(new Vector3().crossVectors(p.right, p.up).distanceTo(p.normal)).toBeLessThan(1e-5);
  expect(new Vector3().copy(p.normal).length()).toBeCloseTo(1, 5);
  expect(new Vector3().copy(p.at).addScaledVector(p.up,-.51*p.size).distanceTo(p.tail[0]!)).toBeLessThan(.001);
  const n = p.tail.length - 1;
  expect(n).toBe(9);
  let length = 0;
  for (let j = 0; j < n; j++) length += new Vector3().copy(p.tail[j]!).distanceTo(p.tail[j+1]!);
  expect(length / p.size).toBeCloseTo(1.3, 1);
}

it.each([20,30,60,120])('catches only the streamer the open canopy actually crosses at %i Hz', hz => {
  // Three different approaches through the same two moving windblown tails.
  for (const side of [-1, 0, 1]) {
    const f = new KiteFlight(), h = rider();
    h.pos.x = 3.5 + side*1.375; h.pos.z = 113.065 + side*1.735;
    f.begin(true,true);
    const seen = [];
    for (let j = 1; j <= hz*7; j++) {
      h.pos.y = 258 + 3.5*(j/hz - 2.9);
      const caught = f.tick(1/hz,h,null,null);
      if (caught) seen.push(caught);
      if (j % hz === 0) for (const p of f.pair) if (p.size > 0) check(p);
    }
    expect(seen).toEqual(side < 0 ? ['red'] : side > 0 ? ['jade'] : []);
    expect(f.pair.filter(p => p.held)).toHaveLength(Math.abs(side));
    f.end();
    for (let i = 0; i < hz; i++) expect(f.tick(1/hz,h,null,null)).toBeNull();
    expect(f.pair.every(p => !p.held && !p.size)).toBe(true);
  }
});

it('keeps a swept crossing between frames and ignores a shut canopy, an absent kite or a missing ride', () => {
  for (const state of ['open','dive','folded','floor','absent','stopped']) {
    const f = new KiteFlight(), h = rider();
    if (state !== 'stopped') f.begin(state !== 'absent', true);
    if (state === 'floor') h.grounded = true;
    if (state === 'dive') h.st = 'dive';
    if (state === 'folded') h.open = .2;
    for (let n = 0; n < 56; n++) f.tick(.05,h,null,null);
    h.pos.y = 256.79;
    expect(f.tick(.05,h,null,null)).toBeNull();
    h.pos.y = 257.77;
    expect(f.tick(.05,h,null,null), state).toBe(state === 'open' ? 'red' : null);
    if (state === 'open') {
      const knot = f.pair[0].tail.at(-1)!;
      // The knot travelled almost a metre relative to the canopy
      // between these two steps. Carry it on the struck surface.
      expect(knot.y).toBeCloseTo(h.pos.y + 2.8, 1);
    }
  }
});

it.each([30,60,120])('keeps the spread wing in motion and the knot on the tilted ribs at %i Hz', hz => {
  const f = new KiteFlight(), h = rider(), p = f.pair[0];
  f.begin(true,true);
  const axis = new Vector3(.17,.96,-.09).normalize(), crown = new Vector3();
  const wing = new Vector3(), last = new Vector3();
  let peak = 0, sampled = 0;
  for (let i = 1; i <= 5*hz; i++) {
    h.pos.y = 258 + 3.5*(i/hz - 2.9);
    f.tick(1/hz,h,null,null);
    if (!p.held) continue;
    const draw = { ...h, axis, crown: crown.copy(h.pos).add({ x: .08, y: 2.8, z: .14 }) };
    f.seat(draw);
    const knot = p.tail.at(-1)!.clone().sub(crown);
    const below = -knot.dot(axis);
    const radius = knot.addScaledVector(axis,below).length()/RIB.radius;
    expect(radius).toBeLessThanOrEqual(1.001);
    expect(below).toBeCloseTo(RIB.drop * radius**1.9, 2);
    const first = p.at.clone();
    f.seat(draw);
    expect(first.distanceTo(p.at)).toBeLessThan(.0001);
    wing.copy(p.at).addScaledVector(p.right,.76).sub(h.pos);
    if (sampled++) peak = Math.max(peak, last.distanceTo(wing)*hz);
    last.copy(wing);
  }
  expect(sampled).toBeGreaterThan(2*hz);
  expect(peak).toBeLessThan(10);
});

it('hangs by the upper loop through gusts and never picks up a returned kite', () => {
  const f = new KiteFlight(), h = rider();
  f.begin(true,true);
  for (let n = 0; n < 160; n++) {
    h.pos.y += .06;
    expect(f.tick(1/30,h,red,jade)).toBeNull();
    for (const [i, peg] of [red,jade].entries()) {
      const p = f.pair[i]!;
      expect(p.home && !p.held).toBe(true);
      expect(p.size).toBeCloseTo(.84);
      expect(new Vector3().copy(p.at).addScaledVector(p.up,.51*p.size).distanceTo(peg.at)).toBeLessThan(.001);
      expect(p.normal.x).toBeGreaterThan(.97);
      expect(p.tail.every(v=> v.x >= -13.72 && v.y >= 250.05)).toBe(true);
      if (!(n%10)) check(p);
    }
  }
  f.end();
  f.tick(.05,h,red,null);
  expect(f.pair[0]!.home).toBe(true);
  expect(f.pair[1]!.size).toBe(0);
});
