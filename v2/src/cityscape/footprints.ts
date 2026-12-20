// For small static props on decks outside the ground shadow map. The radius
// includes the feather. Coordinates are in the parent room's metres.
import * as T from 'three/webgpu';
import { Geo } from '../look/geo';
import { attribute } from '../look/tsl';

type Foot = readonly [x: number, y: number, z: number, radiusX: number, radiusZ: number, opacity?: number];

export function footprints(feet: readonly Foot[]) {
  const g = new Geo(), n = 8;
  for (const [x, y, z, rx, rz, darkness = .62] of feet) {
    const start = g.vertexCount;
    g.grid(n, n, (u,v,p) => p.set(x+rx*(2*u-1), y+.013, z+rz*(1-2*v)));
    for (let j=0; j<=n; j++) for (let i=0; i<=n; i++) {
      const r2 = (2*i/n-1)**2 + (2*j/n-1)**2;
      g.col[(start + j*(n+1) + i)*4] = darkness*Math.max(0,1-r2)**2;
    }
  }
  const material = new T.MeshBasicNodeMaterial({color:0x170f10, transparent:true, depthWrite:false});
  // Wet paving already draws over a structural slab at factor -2.
  material.polygonOffset = true;
  material.polygonOffsetUnits = material.polygonOffsetFactor = -2.5;
  material.opacityNode = attribute('aCol','vec4').x;
  const mesh = new T.Mesh(g.build(),material);
  mesh.name = 'Contact shadows';
  return mesh;
}
