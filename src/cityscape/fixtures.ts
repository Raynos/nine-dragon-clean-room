import * as T from 'three/webgpu';
import { Geo } from '../look/geo';

/** Small articulated fittings use the regular material and share a single draw
 * per moving part. The much larger street around them uses the building kit. */
export function metalwork(g: Geo, mat: T.Material): T.Mesh {
  const geo = g.build(), c = geo.getAttribute('aCol');
  const rgb = new Float32Array(c.count * 3);
  for (let i = 0; i < c.count; i++) {
    rgb[i * 3] = c.getX(i);
    rgb[i * 3 + 1] = c.getY(i);
    rgb[i * 3 + 2] = c.getZ(i);
  }
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3));
  geo.deleteAttribute('aCol'); geo.deleteAttribute('aFace');
  const m = new T.Mesh(geo, mat);
  m.receiveShadow = true;
  return m;
}
export function lettering(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  paint(ctx);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map });
}
/** Fixture drawings dimension fittings about their centres, just like box().
 * Geo.cyl itself starts at the base and grows along its positive axis. */
export class Fittings extends Geo {
  drum(r0:number,r1:number,h:number,n:number,x=0,y=0,z=0,axis:'x'|'y'|'z'='y',caps=true):this {
    return this.cyl(r0,r1,h,n,x-(axis==='x'?h/2:0),y-(axis==='y'?h/2:0),z-(axis==='z'?h/2:0),axis,caps);
  }
}
