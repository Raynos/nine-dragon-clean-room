import { expect, it } from 'vitest';
import { PODIUM } from '../../../src/look/light/kowloon/podium';
import { Day } from '../../../pages/city/day';
import { coast, oppositeBank } from '../../../src/look/light/harbour';

it.each([true,false])('keeps the shopfronts back from the five nearest streets (touch %s)', phone => {
  const day = new Day();
  const bank = oppositeBank(day['way'],day['under'],day['far'],phone);
  const g = bank.geometry;
  const p = g.getAttribute('iHarbour'), s = g.getAttribute('iPlot'), t = g.getAttribute('iTurn');
  let houses = 0, tight = Infinity;
  try {
    for (let i=0; i<p.count; i++) {
      if ((t.getW(i)!==0 && t.getW(i)!==PODIUM) || s.getW(i)<-1 || p.getY(i)-s.getY(i)/2 > .01) continue;
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x,z);
      const d = r - coast(Math.atan2(z,x));
      if (d<8 || d>=488) continue;
      houses++;
      const lane = Math.floor((d-1.5)/81);
      if (lane<0 || lane>5) throw Error('Unknown frontage');
      const end = lane*81+1.5;
      const c = t.getX(i), a = t.getY(i);
      for (const u of [-.5,0,.5]) for (const v of [-.5,0,.5]) {
        const xx = x+c*u*s.getX(i)-a*v*s.getZ(i), zz = z+a*u*s.getX(i)+c*v*s.getZ(i);
        const from = Math.hypot(xx,zz)-coast(Math.atan2(zz,xx));
        if (lane>0) tight = Math.min(tight, from-end);
        if (lane<5) tight = Math.min(tight, end+81-from);
      }
    }
    expect(houses).toBeGreaterThan(350);
    // 7.5 m of carriageway to either side, and a footway. Test the
    // middle of each long wall too where the land bends away from it.
    expect(tight).toBeGreaterThan(8.55);
  } finally {
    g.dispose(); bank.material.dispose(); day.dispose();
  }
});
