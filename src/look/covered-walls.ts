// An opaque wall hides a whole block only if its projection covers all
// eight corners from the current eye. Never share this test with the
// reflection: its near plane cuts off everything below the paving.
import { Box3, Vector3, type Frustum } from 'three/webgpu';
import type { PlacePart } from './place';
import type { Vec } from '../core/hook';
import { COVERED_ROAD, STREET } from './street-plan';

interface Face {
  axis: number; depth: number; l: number; r: number; b: number; t: number;
}
const inset = .086;

export class CoveredWalls {
  private readonly walls: Face[] = [];
  private readonly bounds: Box3[] = [];
  private readonly active: Face[] = [];
  private count = 0;
  private x = 0;
  private y = 0;
  private z = 0;

  constructor(private readonly height: number, paving: readonly PlacePart[] = []) {
    // Only the panels used to draw the active mirror. Looking across a
    // stairwell or a grate must still reveal the lower levels.
    for (const p of paving) {
      if (p.x+p.hx < STREET.start-13 || p.x-p.hx > STREET.end+13 ||
          p.z+p.hz < STREET.left-12 || p.z-p.hz > STREET.right+12) continue;
      const depth = height+.03;
      this.walls.push({axis:1,depth,l:p.z-p.hz+inset,r:p.z+p.hz-inset,b:p.x-p.hx+inset,t:p.x+p.hx-inset});
      this.bounds.push(new Box3(new Vector3(p.x-p.hx,depth,p.z-p.hz),new Vector3(p.x+p.hx,depth,p.z+p.hz)));
    }
    for (const p of COVERED_ROAD.boxes) {
      // Only intact boxes drawn by dressStreet. Counters, delivery
      // gates, railings and stairs all have open parts.
      if (!['shop','wall','soffit','deck'].includes(p.kind)) continue;
      const h = [p.hx,p.hy,p.hz], c = [p.x,p.y+height,p.z];
      const axis = h.indexOf(Math.min(...h)), i = (axis+1)%3, j = (axis+2)%3;
      if (h[i] < .7 || h[j] < .7) continue;
      this.walls.push({axis,depth:c[axis],l:c[i]-h[i]+inset,r:c[i]+h[i]-inset,b:c[j]-h[j]+inset,t:c[j]+h[j]-inset});
      this.bounds.push(new Box3(
        new Vector3(c[0]-p.hx,c[1]-p.hy,c[2]-p.hz),
        new Vector3(c[0]+p.hx,c[1]+p.hy,c[2]+p.hz)));
    }
    for (const wall of this.walls) this.active.push({...wall});
  }

  // Precompute slopes once per view. Stay well away from the near plane
  // and ignore remote, nearly edge-on walls to bound the CPU work.
  view(eye: Vec, near: number, frustum?: Frustum): this | undefined {
    this.count = 0;
    const {x,y,z} = eye;
    if (x<STREET.start-3 || x>STREET.end+3 || y<this.height-.5 || y>this.height+STREET.top ||
        z<STREET.left-4 || z>STREET.right+4) return;
    this.x = x; this.y = y; this.z = z;
    for (let k=0;k<this.walls.length;k++) {
      if (frustum && !frustum.intersectsBox(this.bounds[k])) continue;
      const w = this.walls[k];
      const u = w.axis===0 ? y : w.axis===1 ? z : x;
      const v = w.axis===0 ? z : w.axis===1 ? x : y;
      const depth = w.depth-(w.axis===0 ? x : w.axis===1 ? y : z);
      const d = Math.abs(depth);
      if (d<Math.max(1.15,near*6) || d>22) continue;
      const a = Math.max(w.l-u,0,u-w.r), b = Math.max(w.b-v,0,v-w.t);
      if (a*a+b*b>Math.min(17*d*d,290)) continue;
      const s = this.active[this.count++];
      s.axis = w.axis;
      s.depth = depth;
      s.l = (w.l-u)/d; s.r = (w.r-u)/d;
      s.b = (w.b-v)/d; s.t = (w.t-v)/d;
    }
    return this.count ? this : undefined;
  }

  hidden({min,max}: Box3): boolean {
    const x0 = min.x-this.x, x1 = max.x-this.x, y0 = min.y-this.y, y1 = max.y-this.y;
    const z0 = min.z-this.z, z1 = max.z-this.z;
    for (let i=0;i<this.count;i++) {
      const s = this.active[i];
      if (s.axis===2 ? behind(s,z0,z1,x0,x1,y0,y1) :
          s.axis===1 ? behind(s,y0,y1,z0,z1,x0,x1) : behind(s,x0,x1,y0,y1,z0,z1)) return true;
    }
    return false;
  }
}

// Test the most exposed corner against each of the four side planes.
// Both depth extrema matter when the viewer is outside the rectangle.
function behind(s: Face, low: number, high: number, l: number, r: number, b: number, t: number) {
  const a = s.depth > 0 ? low : -high;
  if (a <= Math.abs(s.depth)+.14) return false;
  const f = s.depth > 0 ? high : -low;
  return l>s.l*(s.l>0?f:a) && r<s.r*(s.r>0?a:f) && b>s.b*(s.b>0?f:a) && t<s.t*(s.t>0?a:f);
}
