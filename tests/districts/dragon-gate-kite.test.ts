import { expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three/webgpu';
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

it('shows the silk while there is still time to choose the bank', () => {
  // Real eye transforms during the steering prompt. Both targets fit
  // the wide lens. The narrow one follows the chosen direction.
  for (const [t,aspect,fov,which,x,y,z,a,b,c,d] of [
    [1.35,1.6,52,2,-5.9592,254.9943,117.7501,.0016,.4932,.0009,-.8699],
    [1.73,1.6,52,2,-5.5239,255.4171,117.4990,-.0150,.4655,-.0079,-.8849],
    [1.92,1.6,52,2,-4.5896,256.0355,117.3220,-.0357,.4043,-.0158,-.9138],
    [83/60,.46,74,2,-7.2544,255.0942,117.9256,.0078,.4885,.0044,-.8725],
    [88/60,.46,74,2,-7.3675,255.1194,117.7286,.0070,.4898,.0039,-.8718],
    [89/60,.46,74,2,-6.4500,255.1661,119.1268,.0088,.4957,.0050,-.8684],
    [1.92,.46,74,0,-5.7911,256.2760,117.5807,-.0398,.3912,-.0169,-.9193],
    [1,1.6,52,2,-6.6847,254.13182,118.92785,.03585,.486,.01996,-.87299],
    [1.5,1.6,52,2,-4.92929,255.09682,119.30119,-.00232,.48782,-.0013,-.87294],
    [1,1.6,52,2,-6.72445,254.19812,118.63409,.03826,.49078,.02158,-.87018],
    [1.45,1.6,52,2,-6.06194,255.01975,117.50909,-.00047,.4918,-.00026,-.87071],
    [1.45,.46,74,0,-7.46709,255.05195,117.59732,.00764,.50058,.00442,-.86565],
    [89/60,.46,74,1,-6.31216,255.4051,119.30474,.01458,.49127,.00822,-.87085],
  ] as const) {
    const f = new KiteFlight(), h = rider();
    f.begin(true,true);
    for (let j=0; j<Math.round(t*60); j++) f.tick(1/60,h,null,null);
    const lens = new Quaternion(a,b,c,d).normalize().invert(), eye = new Vector3(x,y,z);
    for (const [i,p] of f.pair.entries()) {
      if (which < 2 && i !== which) continue;
      expect(p.size).toBe(1);
      for (const [dir,len] of [[p.up,.57],[p.up,-.6],[p.right,.76],[p.right,-.76]] as const) {
        const v = p.at.clone().addScaledVector(dir,len).sub(eye).applyQuaternion(lens);
        const high = -v.z*Math.tan(fov*Math.PI/360);
        expect(Math.abs(v.y), `time ${t}, target ${i}`).toBeLessThan(.94*high);
        expect(Math.abs(v.x)).toBeLessThan(aspect*high);
      }
    }
  }
});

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

it('lets the loose jade cross the edge of the view, clear of both the left bank and the straight ascent', () => {
  // World-space lens samples on two ordinary keyboard runs. The jade
  // streamer used to pass directly through the lens around 3.8 s.
  const left = [[3.107,3.338,259.40,116.537],[3.304,4.443,260.071,116.152],[3.501,5.314,260.761,115.684],
    [3.704,5.987,261.456,115.146],[3.914,6.561,262.215,114.482],[4.109,6.967,262.86,113.834],[4.316,7.339,263.579,112.983]];
  const straight = [[3.113,4.494,259.517,117.985],[3.343,5.602,260.295,117.252],[3.542,6.299,260.993,116.564],
    [3.743,6.813,261.692,115.86],[3.916,7.168,262.277,115.247],[4.126,7.535,262.974,114.466],[4.348,7.829,263.632,113.629]];
  for (const track of [left,straight]) {
    const f = new KiteFlight(), h = rider(), p = f.pair[1];
    f.begin(true,true);
    let nearest = Infinity;
    for (let i=1; i<=270; i++) {
      const t = i/60;
      h.pos.y = 258 + 3.5*(t - 2.9);
      if (track === straight) { h.pos.x = 3.5; h.pos.z = 113.1; }
      f.tick(1/60,h,null,null);
      const j = track.findIndex(r => r[0]! >= t);
      if (j < 1) continue;
      const a = track[j-1]!, b = track[j]!;
      const eye = new Vector3().fromArray(a,1).lerp(new Vector3().fromArray(b,1),(t-a[0]!)/(b[0]!-a[0]!));
      expect(p.size).toBeGreaterThan(.95);
      expect(p.held).toBe(false);
      nearest = Math.min(nearest, p.at.distanceTo(eye)-.85, ...p.tail.map(k=> k.distanceTo(eye)-.16));
    }
    expect(nearest).toBeGreaterThan(1.48);
    if (track === left) expect(nearest).toBeLessThan(2.85);
  }
});
