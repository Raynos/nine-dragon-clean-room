import { expect, it } from 'vitest';
import { gaps } from '../../../src/look/light/kowloon/gap';
import { rangeGeometry } from '../../../src/look/light/kowloon/range';

it('measures the four horizons of a saddle in metres across the polar join', () => {
  const count = 64, rings = 9, xyz = new Float32Array(3*count*rings);
  const origin = 4*count;
  for (let i = 0; i < count*rings; i++) {
    const angle = i % count * Math.PI * 2/count, radius = 60+10*Math.floor(i/count);
    xyz[i*3] = Math.sin(angle)*radius;
    xyz[i*3+1] = 74;
    xyz[i*3+2] = -Math.cos(angle)*radius;
  }
  expect(Array.from(gaps(xyz,count).slice(origin*4,origin*4+4))).toEqual([0,0,0,0]);
  xyz[(origin+count*2)*3+1] = 94;
  xyz[(origin+count-1)*3+1] = 84;
  const cover = gaps(xyz,count).slice(origin*4,origin*4+4);
  // Sine of a 45 degree horizon. The last column is one step to the left.
  expect(Array.from(cover)).toEqual([0,180,182,0]);
});

it.each([false,true])('shelters the low passes more than the highest peaks, mobile %s', phone => {
  const g = rangeGeometry(phone), p = g.getAttribute('position'), h = g.getAttribute('aHorizon');
  expect(h.count).toBe(p.count);
  expect(h.itemSize).toBe(4);
  expect(h.normalized).toBe(true);
  let sheltered = 0, open = 0, valleys = 0, peaks = 0;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const visible = 1-(h.getX(i)**2+h.getY(i)**2+h.getZ(i)**2+h.getW(i)**2)/4;
    if (y > 500) { open += visible; peaks++; }
    if (y > 15 && y < 90) { sheltered += visible; valleys++; }
  }
  expect(open/peaks).toBeGreaterThan(sheltered/valleys);
  expect(sheltered/valleys).toBeGreaterThan(.3);
  g.dispose();
});
