import { expect, it } from 'vitest';
import { Box3, Vector3 } from 'three/webgpu';
import { IDLE_DIAL, KitchenBell, setNeedle, telephone } from '../../src/cityscape/ward-phone';
import { Geo } from '../../src/look/geo';
import { Build } from '../../src/places/build';
import { inspectionRadio, radioStand, RADIOS } from '../../src/places/stack/receivers';
import { M } from '../../src/metrics';

it('rings twice at the right floor and backs off for speech, tuning and return visits', () => {
  const bell = new KitchenBell(), p = RADIOS.ward.at;
  const upstairs = { ...p, y:p.y+5 }, far = { ...p, z:p.z-15 };
  expect(bell.update(upstairs,0,false,false)).toBe(false);
  expect(bell.update(p,1,true,false)).toBe(false);
  expect(bell.update(p,2,false,false)).toBe(true);
  expect(bell.flash).toBe(true);
  expect(bell.update(p,2.42,false,false)).toBe(false);
  expect(bell.flash).toBe(false);
  expect(bell.update(p,2.6,false,false)).toBe(true);
  expect(bell.flash).toBe(true);
  expect(bell.update(far,3,false,false)).toBe(false);
  expect(bell.update(p,5,false,false)).toBe(false);
  expect(bell.update(p,49,false,false)).toBe(true);
  expect(bell.update(p,49.1,true,false)).toBe(false);
  expect(bell.flash).toBe(false);
  expect(bell.update(p,49.6,false,false)).toBe(false);
  expect(bell.update(p,99,false,false)).toBe(false);
  expect(bell.update(far,100,false,true)).toBe(false);
  expect(bell.update(p,101,false,true)).toBe(false);
  expect(bell.flash).toBe(false);
});

it('keeps the handset and every printed key at the physical stand in the kitchen', () => {
  const body = new Geo().box(.01,.01,.01);
  const start = body.vertexCount, first = body.idx.length;
  const labels = telephone(body);
  const print = 14 * 6; // original keycaps and the two instruction plates
  expect(labels.index!.count).toBe(print + 5 * 6);
  expect((body.idx.length - first + print)/3).toBe(3241);
  expect(Math.min(...body.idx.slice(first))).toBe(start);
  expect(Math.max(...body.idx)).toBeLessThan(body.vertexCount);
  expect(body.nor.length).toBe(body.pos.length);
  expect(body.col.length).toBe(4 * body.vertexCount);
  const booth = new Build(), {x,y,z,yaw} = radioStand('ward');
  inspectionRadio(booth,'ward');
  const lens = booth.parts.filter(p => p.veil).map(p => new Box3(
    new Vector3(p.x-p.hx,p.y-p.hy,p.z-p.hz),new Vector3(p.x+p.hx,p.y+p.hy,p.z+p.hz)));
  const at = new Vector3(x,y,z), up = new Vector3(0,1,0), v = new Vector3();
  const positions = [...body.pos.slice(start*3), ...labels.getAttribute('position').array];
  let bottom = Infinity, top = -Infinity, uncovered = 0;
  for (let i=0; i<positions.length; i+=3) {
    v.fromArray(positions,i);
    bottom = Math.min(bottom,v.y); top = Math.max(top,v.y);
    v.applyAxisAngle(up,yaw).add(at);
    if (!lens.some(box => box.containsPoint(v))) uncovered++;
  }
  expect(uncovered).toBe(0);
  expect(bottom).toBeGreaterThan(.963);
  expect(top).toBeCloseTo(2.345,3);
  for (const p of booth.parts.filter(p=>!p.soft))
    expect(RADIOS.ward.at.x - p.x - p.hx).toBeGreaterThan(M.bodyRadius);
});

it('moves the needle to the saved frequency without shifting a key or refreshing a fixed dial', () => {
  const sheet = telephone(new Geo()), pos = sheet.getAttribute('position');
  const initial = Array.from(pos.array), index = pos.count-4;
  const x = () => pos.getX(index);
  if (!('version' in pos)) throw Error('expected the printed face to use its own position buffer');
  const idle = x(), version = pos.version;
  setNeedle(sheet,IDLE_DIAL);
  expect(pos.version).toBe(version);
  setNeedle(sheet,1058);
  expect(x() - idle).toBeCloseTo(.23,2);
  expect(Array.from(pos.array).slice(0,-12)).toEqual(initial.slice(0,-12));
  setNeedle(sheet,IDLE_DIAL);
  expect(Array.from(pos.array)).toEqual(initial);
});
