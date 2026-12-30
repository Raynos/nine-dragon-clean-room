import { expect, it, vi } from 'vitest';
import { CABIN, cabin } from '../../src/look/kit/car';
import { reaches } from '../../src/look/light/round';
import { Shape } from '../../src/look/parts/shape';
import { Lent, type Lends } from '../../src/zone/city/lent';
import { SPARE } from '../../src/zone/city/indoors';
import * as city from '../../src/zone/city/now';
import { Tubes } from '../../src/one/tubes';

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
