import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { CatCoat } from '../../src/town/animals/coat';
import { gap, path, paving, type Street } from '../../src/town/animals/footing';
import { HOMES } from '../../src/town/animals/homes';
import { StreetCat, crossesDrip } from '../../src/town/animals/prowl';
import { CatRig, LINK } from '../../src/town/animals/rig';

const zero = { x: 0, y: 0, z: 0 },
  away = { x: -14, y: 0, z: 2 };
const floor: Street = {
  cast: (_x, y, _z, _dx, _dy, _dz, far) => (y >= 0 && y <= far ? { t: y, ny: 1 } : null),
  holds: () => false,
  sweepBall: (_r, _x, _y, _z, _dx, _dy, _dz, far) => far,
};

it('requires support under the pads and headroom above them, rejecting gaps and shut doors', () => {
  const across = { x: 3, y: 0, z: 0 };
  expect(path(floor, zero, across)?.length).toBe(3);
  const split: Street = { ...floor, cast: (x, ...ray) => (x > 1 && x < 1.45 ? null : floor.cast(x, ...ray)) };
  expect(path(split, zero, across)).toBeNull();
  const shutter = { ...floor, sweepBall: () => 0.27 };
  expect(path(shutter, zero, across)).toBeNull();
  const p = { ...HOMES[0], ...zero };
  expect(paving({ ...p }, { ...floor, holds: () => true })).toHaveLength(0);
  expect(paving(p, floor)[0]).toEqual(zero);
  expect(HOMES).toHaveLength(6);
});

it.each([30, 60])('turns, takes off and tucks before settling on the workshop shelf at %i fps', hz => {
  const home = HOMES.find(h => h.id === 'workshop')!;
  const bench: Street = {
    ...floor,
    cast(x, y, z, _dx, _dy, _dz, far) {
      const top = Math.abs(x - 4.91) < 0.635 && Math.abs(z - 94.63) < 0.74 ? 240.87 : 240;
      return y >= top && y - top <= far ? { t: y - top, ny: 1 } : null;
    },
  };
  const places = paving(home, bench),
    cat = new StreetCat(home, places, bench);
  const elevated = places.find(p => p.y > 240.1)!;
  expect(elevated.z).toBeCloseTo(94.63);
  expect(path({ ...bench, sweepBall: () => 0 }, cat.pos, elevated)).toBeNull();
  let peak = 0,
    tucked = 0;
  const moods = new Set<string>();
  for (let i = 0; i < hz * 3; i++) {
    cat.tick(1 / hz, { x: 4.91, y: 240, z: 92.46 }, { ...zero, z: 3.4 }, [], []);
    peak = Math.max(peak, cat.pos.y);
    tucked = Math.max(tucked, cat.tuck);
    moods.add(cat.mood);
  }
  expect([...moods]).toEqual(['listen', 'jump', 'land', 'sit']);
  expect(peak).toBeCloseTo(241.105, 2);
  expect(tucked).toBeGreaterThan(0.99);
  expect(cat.pos).toEqual(elevated);
  expect(cat.seat).toBeGreaterThan(0.94);
  expect(Math.cos(cat.facing)).toBeLessThan(-0.98);
});

it('reacts to the right storey, the runner, pedestrian or fight and avoids the occupied pad', () => {
  const h = { ...HOMES[0], ...zero };
  const spots = paving(h, floor);
  for (const cause of ['run', 'fight', 'neighbour']) {
    const c = new StreetCat(h, spots, floor);
    const person = { x: -0.56, y: 0, z: 0 };
    c.tick(1 / 60, { ...person, y: 5 }, zero, [{ ...person, y: -5 }], []);
    expect(c.mood).toBe('sit');
    for (let i = 0; i < 40; i++)
      c.tick(
        1 / 60,
        cause === 'run' ? { x: -3, y: 0, z: 0 } : away,
        { ...zero, x: 4 },
        cause === 'fight' ? [person] : [],
        cause === 'neighbour' ? [{ f: { pos: person } }] : []
      );
    expect(c.fright).toBeGreaterThan(0);
    expect(gap(c.pos, person)).toBeGreaterThan(1);
  }
});

it.each([false, true])('keeps every hock and pad attached through the stride (small=%s)', small => {
  const rig = new CatRig(),
    coat = new CatCoat(rig, small);
  const c = new StreetCat(HOMES[0], [zero], floor);
  const g = coat.geo,
    pos = g.attributes.position,
    color = g.attributes.color;
  expect(g.index!.count / 3).toBeLessThan(small ? 4200 : 7600);
  expect(color.count).toBe(pos.count);
  for (const h of HOMES) {
    coat.dye(h.coat);
    expect(color.array.every(Number.isFinite)).toBe(true);
  }
  const tip = new Vector3();
  for (let i = 0; i < 144; i++) {
    c.seat = Math.max(0, 1 - i / 36);
    c.pace = Math.min(3, i / 33);
    c.stride = i / 26;
    rig.pose(c);
    for (const l of rig.legs) {
      const chain = [l.upper, l.lower, l.ankle, l.paw].filter(n => n >= 0);
      for (let j = 0; j < chain.length - 1; j++) {
        const bone = rig.bones[chain[j]];
        tip
          .set(0, -LINK * bone.scale.y, 0)
          .applyQuaternion(bone.quaternion)
          .add(bone.position);
        expect(tip.distanceTo(rig.bones[chain[j + 1]].position)).toBeLessThan(0.0001);
      }
      expect(rig.bones[l.paw].position.y).toBeGreaterThanOrEqual(0.019);
    }
  }
});

it('walks round the running gutter and keeps the escape route if the dry path is blocked', () => {
  const a=HOMES[0], across={...a,x:a.x+1.08}, dry={...a,x:a.x-2.06};
  const road:Street={...floor,cast:(_x,y,_z,_a,_b,_c,far)=> y>=a.y && y-a.y<=far ? {t:y-a.y,ny:1}:null};
  expect(crossesDrip(a,across,1)).toBe(true);
  expect(crossesDrip(a,dry,1)).toBe(false);
  expect(crossesDrip(a,across,0)).toBe(false);
  expect(crossesDrip({...a,y:253},{...across,y:253},1)).toBe(false);
  const walk=(rain:number,free:boolean) => {
    const cat=new StreetCat(a,free?[a,across,dry]:[a,across],road);
    for(let i=0;i<280;i++) cat.tick(1/60,away,zero,[],[],rain);
    return cat.pos.x;
  };
  expect(walk(0,true)).toBeGreaterThan(a.x);
  expect(walk(1,true)).toBeLessThan(a.x);
  expect(walk(1,false)).toBeGreaterThan(a.x);
});
