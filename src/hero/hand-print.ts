import type { Geo } from './geo';
import { clamp, ss } from './rng';

// One tile, two islands. Give half the height of the finger island to
// the pad. The old skin UVs ran right across the middle of the print
// and the same pores went the whole way around a knuckle.
export function layHand(g: Geo, first: number, thumb: number, scale: number): void {
  for (let i=2*first; i<g.uv.length; i+=2) {
    const x = g.uv[i], arc = g.uv1[i];
    if (arc<-.6) {
      const joint = g.uv1[i+1];
      const sign = x<0 ? -1 : 1;
      const wrap = Math.acos(clamp(arc+2,-1,1))*sign;
      g.uv[i] = (.31 + .267*Math.sin(.5*wrap))/20;
      g.uv[i+1] = (.97 - .48*Math.min(1,joint) - .18*clamp(joint-1,0,1.15) - .103*clamp(joint-2.15,0,2.4))/20;
    } else {
      // The pad at the heel of the thumb is on opposite sides of
      // the two hands. Leave the nail coordinates on the digits alone.
      g.uv1[i] = -.4;
      g.uv[i] = (.81 + .16*clamp(-x*thumb/(.088*scale),-1,1))/20;
      g.uv[i+1] = (.04 + 8.4*g.uv[i+1]/scale)/20;
    }
  }
}

// Millimetre creases, the two folds of each joint, ridges bending
// around the pad. Height and oil vary together under the fingers.
const groove = (d: number, w: number) => {
  const t = Math.max(0,1-Math.abs(d)/w);
  return t*t*(3-2*t);
};
export function handPrint(u: number, v: number, a: number, b: number): [number,number] {
  let fold = 0, ridges = 0, worn = 0;
  if (u<.62) {
    const x = (u-.31)/.267, side = Math.abs(x);
    const inner = ss(.84,.46,side), bend = x*x*.038 + .005*a;
    const joint = v-.49-bend, mid = v-.282-bend*.45;
    fold = (groove(joint,.014)+.53*groove(joint+.021-x*.005,.008)+
      groove(mid,.012)+.59*groove(mid-.016+x*.008,.008))*(.33+.67*inner);
    if (inner && v>.54) {
      const y = (v-.78)*1.94, r = Math.sqrt((x*.61-.036*Math.sin(y*5))**2 + y*y + .0008);
      const pad = inner*ss(.55,.68,v)*ss(.97,.853,v);
      ridges = Math.sin(r*174 + a*.85 + Math.sin(y*18))*pad;
      worn = pad*ss(.48,.07,r);
    }
  } else {
    const x = (u-.81)/.16, palm = ss(.74,.4,Math.abs(x));
    const line = v-.633-.21*x+.16*x*x-.027*a;
    const arch = x-.035-1.19*(v-.396)**2-.027*a;
    fold = palm*(.84*groove(arch,.069)*ss(.09,.24,v)*ss(.82,.66,v)
      + .93*groove(line,.027) + .46*groove(line-.038+x*.029,.016)*ss(.1,-.3,x)
      + .63*groove(v-.8+.073*x*x-.032*a,.023) + .31*groove(v-.237-.08*x-.023*a,.012));
    worn = palm*groove(v-.78,.23);
  }
  const grain = a*.1+b*.17;
  return [.75+grain-.49*fold+.096*ridges+.074*worn, .5+grain-.4*fold+.28*worn];
}
