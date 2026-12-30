import type { Pane } from '../../look/parts/shape';
import { PLAN, TEMPLE } from './plan';

// See tools/look/street-probes.mjs. A camera looking out from the centre
// of each facade. Its right is the left edge of the window seen outside.
export const fronts = PLAN.fronts.filter(f => !f.kind || f.kind === 'house').map(f => {
  const [a,b] = f.left, [c,d] = f.right, length = Math.hypot(c-a,d-b);
  return {id:f.id, x:(a+c)*.5, z:(b+d)*.5, u:(c-a)/length, v:(d-b)/length, length, top:f.top};
});

// Estimate the plane of the mirrored wall along the outward normal.
// A ray that only sees the skyline gets a more distant plane.
function across(x: number, z: number, u: number, v: number): number {
  let best = 60;
  for (const other of fronts) {
    const faces = other.u*u + other.v*v;
    if (faces > -.15) continue;
    const d = ((x-other.x)*other.v - (z-other.z)*other.u)/faces;
    if (d < 3 || d > best) continue;
    const along = (x-d*v-other.x)*other.u + (z+d*u-other.z)*other.v;
    if (Math.abs(along) <= other.length*.5 + .5) best = d;
  }
  const dx = TEMPLE.x-x, dz = TEMPLE.z-z, d = dz*u - dx*v;
  if (d > 5 && Math.abs(dx*u+dz*v) < 7) best = Math.min(best, Math.max(4,d-4));
  return best;
}

export function setProbes(panes: readonly Pane[]): void {
  for (const p of panes) {
    if (p.room%16 >= 8) continue;
    const [u,,v] = p.right, x = p.at[0]+u*p.wide*.5, z = p.at[2]+v*p.wide*.5;
    const y = p.at[1]+p.tall*.5;
    for (let i=0; i<fronts.length; i++) {
      const f = fronts[i];
      if (f.u*u + f.v*v < .999 || y > f.top || y < 250) continue;
      const along = (x-f.x)*u + (z-f.z)*v, out = (z-f.z)*u - (x-f.x)*v;
      if (Math.abs(along) > f.length*.5 || out < -.15 || out > 1.8) continue;
      // Four bytes per corner. The local offset from the middle of
      // the pane is added per fragment so a single pane never shears.
      p.probe = [i+1, Math.round(along*16)+128, Math.round((y-256.04)*8)+64, Math.round(across(x,z,u,v)*4)];
      break;
    }
  }
}
