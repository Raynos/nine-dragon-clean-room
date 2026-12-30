// Three tiny curved vanes precede the birds in the same vertex upload.
// A folded edge and a paler shaft catch different amounts of skylight.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Drift } from './drift';

const width=[.008,.016,.112,.166,.172,.143,.081,.002];
const verts=3*width.length, stride=3*verts;
const count=12*(width.length-1);
const centre=new THREE.Vector3(), angles=new THREE.Euler(), rotation=new THREE.Matrix4();

export class Vanes {
  readonly floats:number;
  readonly indices:number;
  constructor(private readonly drift:Drift) {
    this.floats=stride*drift.plumes.length;
    this.indices=count*drift.plumes.length;
  }
  pattern(vane:Float32Array, ink:Uint8Array, idx:Uint16Array):void {
    let k=0;
    for(let q=0;q<this.drift.plumes.length;q++) {
      for(let row=0;row<width.length;row++) {
        const i=q*verts+row*3, v=row/(width.length-1);
        for(let j=0;j<3;j++){
          const m=(i+j)*3, u=(i+j)*4;
          const pale=j===1 || row<2;
          const y=pale ? 166 : (q===1 ? 57 : 89) + (row===6 ? 32 : 0);
          ink[m]=y; ink[m+1]=y+3; ink[m+2]=y+9;
          vane[u]=.25+(j-1)*.078; vane[u+1]=v*.121; vane[u+2]=1;
          if (j===2 || row===width.length-1) continue;
          const p=i+j;
          idx[k++]=p; idx[k++]=p+3; idx[k++]=p+4;
          idx[k++]=p; idx[k++]=p+4; idx[k++]=p+1;
        }
      }
    }
  }
  draw(origin:Vec, xyz:Float32Array, normal:Float32Array, sphere:THREE.Sphere):boolean {
    if(!this.drift.live) return false;
    let i=0;
    for(const p of this.drift.plumes) {
      centre.copy(p.at).sub(origin);
      if(p.scale) sphere.expandByPoint(centre);
      const m=rotation.makeRotationFromEuler(angles.set(p.pitch,p.yaw,p.roll,'YXZ')).elements;
      for(let row=0;row<width.length;row++) {
        const v=row/(width.length-1);
        for(let j=-1;j<=1;j++){
          const x=p.scale*(j*width[row]!*(j===1 ? .76 : 1)-v*v*.068);
          const y=p.scale*(v*v*.106-.026*j*j);
          const z=p.scale*(v-.5);
          for(let d=0;d<3;d++){
            xyz[i]=centre.getComponent(d)+m[d]*x+m[d+4]*y+m[d+8]*z;
            normal[i]=m[d]*.24*j+m[d+4]-m[d+8]*v*.19;
            i++;
          }
        }
      }
    }
    return true;
  }
}
