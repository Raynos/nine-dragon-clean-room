import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { rangeGeometry } from '../../../src/look/light/kowloon/range';
import { CREDITS } from '../../../src/credits';

it.each([false,true])('retains Lion Rock above the clear east channel without crossing the playable city, phone %s', phone => {
  const geometry = rangeGeometry(phone);
  const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal'), ids = geometry.index!;
  expect(ids.count % 3).toBe(0);
  expect(p.count).toBeLessThan(phone ? 26000 : 102000);
  const size = phone ? 768 : 1536;
  let mainland = 0, high = -1, channel = 0, min = Infinity, top = -1, up = 1;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = Math.hypot(x, z), a = Math.atan2(x,-z) * 180/Math.PI;
    min = Math.min(min,d);
    up = Math.min(up,n.getY(i));
    top = Math.max(top, y);
    if (d > 9350 && Math.abs(a)<39) mainland = Math.max(mainland,y);
    if (d < 3900 && Math.abs(a+7)<1.5) high = Math.max(y,high);
    if (d < 3900 && Math.abs(a-135)<3) channel = Math.max(y,channel);
  }
  expect(high).toBeGreaterThan(400);
  expect(mainland).toBeGreaterThan(680);
  expect(top).toBeGreaterThan(760);
  expect(channel).toBeLessThan(77);
  expect(min).toBeGreaterThan(2570);
  expect(up).toBeGreaterThan(0);
  let row = Infinity, seam = 0;
  for (let i = 0; i < ids.count; i+=3) {
    const a = ids.getX(i), b = ids.getX(i+1), c = ids.getX(i+2);
    const strip = Math.floor(Math.min(a,b,c)/size);
    if (strip > row || Math.max(a,b,c)>=p.count) throw Error('terrain drawn through a nearer hill');
    if (Math.max(a%size,b%size,c%size)-Math.min(a%size,b%size,c%size)===size-1) seam++;
    row = strip;
  }
  expect(seam).toBeGreaterThan(20);
  // The harbour pass already covers the sea. Don't spend the vertices
  // for a second sea out to the horizon, or leave out a single islet.
  let active = 0;
  for (let j = 0; j < p.count-size; j++) {
    const right = j % size === size-1 ? j+1-size : j+1;
    if (p.getY(j) || p.getY(j+size) || p.getY(right) || p.getY(right+size)) active++;
  }
  expect(ids.count).toBe(6*active);
  expect(active).toBeLessThan(.85*p.count);
  geometry.dispose();
});

it('acknowledges the source survey in the game', () => {
  expect(CREDITS.some(c => c.text.includes('SRTM data courtesy of the U.S. Geological Survey'))).toBe(true);
});
