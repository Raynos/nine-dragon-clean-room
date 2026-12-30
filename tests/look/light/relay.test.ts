import { expect, it } from 'vitest';
import { rangeGeometry } from '../../../src/look/light/kowloon/range';
import { relays } from '../../../src/look/light/kowloon/relay';

it.each([false, true])('covers the mast bases with the nearer hillside, mobile %s', phone => {
  const land = rangeGeometry(phone);
  const view = rangeGeometry(phone,relays);
  const p = view.getAttribute('position'), n = view.getAttribute('normal'), c = view.getAttribute('aHorizon');
  const width = phone ? 768 : 1536, base = land.getAttribute('position').count;
  const faces = view.index!.array, rocks = land.index!.array;
  expect(p.count).toBe(n.count);
  expect(p.count).toBe(c.count);
  expect(p.count-base).toBeLessThan(6000);
  expect(faces.length-rocks.length).toBeLessThan(12000);
  const lights = new Set<number>();
  let i = 0, row = Infinity;
  for (let t=0; t<faces.length; t+=3) {
    const a=faces[t]!, b=faces[t+1]!, d=faces[t+2]!;
    if (a < base) {
      if (rocks[i++]!==a || rocks[i++]!==b || rocks[i++]!==d) throw Error('a hill changed');
      row = Math.floor(Math.min(a,b,d)/width);
      continue;
    }
    const at = row*width;
    for (const k of [a,b,d]) {
      if (k>=p.count || k<base || n.getY(k)>=0) throw Error('mixed face');
      const r = Math.hypot(p.getX(k),p.getZ(k));
      const metres = Math.hypot(p.getX(at),p.getZ(at));
      if (Math.abs(r-metres)>24) throw Error('wrong order along the ridge');
      if (c.getW(k)>.8) lights.add(row);
    }
  }
  expect(i).toBe(rocks.length);
  expect(lights.size).toBeGreaterThanOrEqual(4);
  land.dispose(); view.dispose();
});
