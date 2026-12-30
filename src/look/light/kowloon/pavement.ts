// Bake the actual footprints into the same XZ plane the sky ray hits.
// R holds obscured sky, G the height of the first wall, B and A the
// spill from amber and cold shopfronts. One survey per city, no readback.
import * as THREE from 'three/webgpu';
import type { Offshore } from '../ferry';
import { FLATS, PODIUM } from './podium';

// Enclose the furthest point on the fifth road, plus enough room to
// follow sunlight across the next block before the field runs out.
export const WATERFRONT = 2816;

export function pavement(lots: readonly Offshore[], phone: boolean, shore: (angle: number) => number): THREE.DataTexture {
  const n = phone ? 704 : 1024, step = WATERFRONT/n;
  const bytes = new Uint8Array(n*n*4);
  for (const b of lots) {
    const upper = b.part === FLATS, shop = b.part === PODIUM;
    if (b.velocity || b.pier < -1 || (!upper && !shop && (b.base !== 0 || b.part))) continue;
    // Allow one whole block and a long low sun ray beyond the blend.
    const limit = shore(Math.atan2(b.z,b.x)) + 647;
    if (b.x*b.x + b.z*b.z > limit*limit) continue;
    const c = Math.cos(b.turn), s = Math.sin(b.turn);
    const a = b.deep*.5, d = b.wide*.5;
    const reach = Math.min(27, 10+b.high*.2);
    const dx = a*Math.abs(c)+d*Math.abs(s)+reach;
    const dz = a*Math.abs(s)+d*Math.abs(c)+reach;
    const i0 = Math.max(0,Math.floor((b.x-dx)/step+n*.5));
    const i1 = Math.min(n,Math.ceil((b.x+dx)/step+n*.5));
    const j0 = Math.max(0,Math.floor((b.z-dz)/step+n*.5));
    const j1 = Math.min(n,Math.ceil((b.z+dz)/step+n*.5));
    // Use the same dye and ground floor as the windows on the mesh.
    const dye = b.seed*57.77%1;
    const channel = dye >= .61 && dye < .91 ? 3 : 2;
    const wattage = upper || (!shop && b.high < 20.5) ? 0 : (b.pier < 0 ? 123 : 182);
    const height = Math.min(255, Math.round(b.base+b.high));
    for (let j=j0; j<j1; j++) {
      const z = (j+.5-n*.5)*step-b.z;
      for (let i=i0; i<i1; i++) {
        const x = (i+.5-n*.5)*step-b.x;
        const u = c*x+s*z, v = c*z-s*x;
        const across = Math.abs(u)-a, end = Math.abs(v)-d;
        const U = Math.max(0,across), V = Math.max(0,end);
        const r2 = U*U+V*V;
        if (r2 >= reach*reach) continue;
        const k = (j*n+i)*4;
        // Close courtyards receive shade from all four sides. Leave
        // space right under the sill for the cast light to bleed out.
        const shade = (1-r2/(reach*reach))/(1+r2*.018);
        bytes[k] = 255-(255-bytes[k]!)*(1-.95*shade);
        const cover = Math.min(1,.5-Math.max(across,end)/step);
        if (cover>0) bytes[k+1] = Math.max(Math.round(cover*height),bytes[k+1]!);
        if (!wattage || r2>144 || Math.max(across,end)<-step) continue;
        const bay = Math.floor((across>end ? v : u)/4.8);
        const lit = (b.seed*271+bay*.618+90)%1;
        const cast = wattage*(lit>.34 ? .16+lit*lit : .09)/(1+r2*.088);
        bytes[k+channel] = Math.min(255, bytes[k+channel]!+cast);
      }
    }
  }
  const map = new THREE.DataTexture(bytes,n,n);
  map.name = 'Shops across the water';
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}
