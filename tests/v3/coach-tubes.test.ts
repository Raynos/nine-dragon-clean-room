import { Matrix4, Vector4 } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { ceiling } from '../../src/faces/ceiling';
import { CABIN, cabin, TUBES } from '../../src/look/kit/car';
import { carShape } from '../../src/rides/cable-look';
import { panes } from '../../src/rides/panes';
import { CABLE_CAR } from '../../src/move/cars';
import { reaches } from '../../src/look/light/round';
import { Shape } from '../../src/look/parts/shape';
import { Lent, type Lends } from '../../src/zone/city/lent';
import { SPARE } from '../../src/zone/city/indoors';
import * as city from '../../src/zone/city/now';
import { Tubes } from '../../src/one/tubes';

it('places every fixed window at the same level and spacing in the coach and in the eye', () => {
  const glass = carShape({ boarding: true }).glass.build();
  const p = glass.getAttribute('position');
  expect(p.count).toBe(24 * 4);
  const front = [], ends = [];
  for (let i = 0; i < p.count; i += 4) {
    const x = (p.getX(i) + p.getX(i + 2)) / 2, z = (p.getZ(i) + p.getZ(i + 2)) / 2;
    expect(p.getY(i)).toBeCloseTo(panes.sill);
    expect(p.getY(i + 2)).toBeCloseTo(panes.top);
    if (Math.abs(x) < 2.3) {
      expect(Math.abs(z)).toBeCloseTo(CABLE_CAR.hz - panes.inset);
      ends.push([Math.sign(z), Number(Math.abs(x).toFixed(3))]);
    } else {
      const door = Math.abs(z) < 1.3;
      expect(Math.abs(x)).toBeCloseTo(CABLE_CAR.hx - panes.inset - (door ? .09 : 0));
      front.push(Number((-z * Math.sign(x)).toFixed(3)));
    }
  }
  expect(ends).toEqual([[1, 1.494], [1, 1.494], [-1, 1.43], [-1, 1.43]]);
  const side = [-6.31, -4.93, -3.55, -2.17, -.631, .631, 2.11, 3.49, 4.87, 6.25];
  expect(front.sort()).toEqual([...side, ...side].sort());
  glass.dispose();
});

it('sees the eight tubes in the same places from a seat through the ride, never from the roof or platform', () => {
  const tubes = new Tubes(), car = { x: -8.9, y: 249, z: 66.4 }, feet = { x: .4, y: .03, z: 3.4 };
  const ball = new Matrix4(), out = new Vector4();
  const at = (x = 1.7, y = 1.38, z = -4) => ceiling.seen(ball.makeTranslation(car.x + x, car.y + y, car.z + z), out);
  const scene = new Shape();
  cabin(scene);
  try {
    for (car.z of [66.4, 12.1, -281.2]) {
      tubes.follow(feet, car);
      const eye = at();
      expect(eye).toBe(out);
      expect(eye.x).toBeCloseTo(1.7);
      expect(eye.y).toBeCloseTo(1.38 - CABIN.high + TUBES.inset);
      expect(eye.z).toBeCloseTo(-4);
      expect(eye.w).toBe(1);
      const { x, y, z, w } = ceiling.shape;
      expect(w).toBeCloseTo(.58);
      expect(scene.lamps.filter(l => Math.abs(l.at[0]) === x && [y, z].includes(Math.abs(l.at[2])))).toHaveLength(8);
      expect(at(0, CABIN.high + .01).w).toBe(0);
      expect(at(0, 1.2, CABIN.z + .02).w).toBe(0);
      expect(at(CABIN.x + .02).w).toBe(0);
      expect(at(0, -.05).w).toBe(0);
    }
    feet.y = 2.24; tubes.follow(feet, car);
    expect(at().w).toBeGreaterThan(0);
    expect(at().w).toBeLessThan(1);
  } finally { tubes.stop(); }
  expect(at().w).toBe(0);
});

it('borrows four lamps at the hanging pairs and confines their light to the moving cabin', () => {
  const scene = new Shape();
  cabin(scene);
  const trays = [...new Set(scene.lamps.map(l => l.at[2]))].sort((a, b) => a - b);
  expect(trays).toHaveLength(4);
  const lamps = new Lent(), shade = vi.fn(), carry = vi.fn();
  const light = { fill: { value: 0 }, near: { shade, tint: vi.fn() }, carry } as unknown as Parameters<Lent['draw']>[1];
  const call = vi.spyOn(city, 'lends').mockImplementation(list => { lamps.lamps = list; });
  const car = { x: -8.9, y: 249, z: 66.4 };
  const rider = { x: 0, y: .03, z: 21 };
  const tubes = new Tubes();
  const burn = (): readonly Lends[] => {
    tubes.follow(rider, car);
    lamps.draw(car, light, 8, false);
    return lamps.lamps ?? [];
  };
  try {
    expect(burn()).toHaveLength(0);
    expect(call).not.toHaveBeenCalled();
    rider.z = 3.4;
    const live = burn();
    expect(live).toHaveLength(4);
    const shadows = live.map(l => l.shade);
    expect(live.map(l => Number((l.at[2] - car.z).toFixed(2))).sort((a, b) => a - b)).toEqual(trays);
    for (const l of live) {
      const h = l.at[1] - car.y;
      expect(h).toBeCloseTo(CABIN.high - .2);
      expect(l.power).toBeGreaterThan(.5);
      expect(reaches(l.shade!, 1.65, 1.45 - h, -.5)).toBeGreaterThan(.95);
      for (const x of [0, .2, 1.8, 2.5]) expect(reaches(l.shade!, x, 2.91 - h, 0)).toBeLessThan(.05);
      expect(reaches(l.shade!, 4, 1.4 - h, 0)).toBeLessThan(.05);
      expect(shade.mock.calls.some(([, map]) => map === l.shade)).toBe(true);
    }
    const place = live.map(l => l.at[2]);
    car.z -= 19;
    burn().forEach((l, i) => {
      expect(l.shade).toBe(shadows[i]);
      expect(l.at[2]).toBeCloseTo(place[i]! - 19);
    });
    rider.y = 2.89;
    expect(burn()).toHaveLength(0);
    expect(carry).toHaveBeenCalledWith(8, ...SPARE[0]!.at);
    expect(shade).toHaveBeenCalledWith(8, null);
    rider.y = .03; burn();
    tubes.stop(); expect(call).toHaveBeenLastCalledWith(null);
    call.mockClear(); tubes.stop(); expect(call).not.toHaveBeenCalled();
  } finally { call.mockRestore(); }
});
