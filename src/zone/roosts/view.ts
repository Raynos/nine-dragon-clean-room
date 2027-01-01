import * as THREE from 'three/webgpu';
import { between } from '../../core/breath';
import type { Vec } from '../../core/hook';
import type { Drift } from './drift';
import { Vanes } from './vanes';
import { coat, plumage } from './down';
import { Cut } from './feathers';
import { Loft, type Pigeon, type Roost } from './flight';

const {sin,cos} = Math;
const cache = new Map<number,Cut>();
function coatId(b:Pigeon):number {
  return b.ring ? -1 : b.coat===4 || b.coat===8 ? 4 : b.coat===2 || b.coat===7 ? 1 : b.coat;
}
function pattern(b: Pigeon): Cut {
  const key=coatId(b);
  let cut=cache.get(key);
  if (!cut) cache.set(key,(cut=new Cut(b.coat,b.ring)));
  return cut;
}
// Cut one pattern at a time as the street comes within sight. Keep
// the cached geometry, and only allocate the mesh if he is still there.
export async function prepare(site: Roost): Promise<Loft> {
  const flock=new Loft(site);
  if(!plumage.is) await plumage.soon();
  if(flock.birds.some(b=>!cache.has(coatId(b)))) {
    await between((function* () {
      for(const bird of flock.birds) {
        if(cache.has(coatId(bird))) continue;
        pattern(bird);
        yield;
      }
    })());
  }
  return flock;
}

const body = new THREE.Matrix4(), segment = new THREE.Matrix4(), skull = new THREE.Matrix4();
const hinge = new THREE.Vector3(), offset = new THREE.Vector3(), angles = new THREE.Euler();
function rotate(point: THREE.Vector3,yaw: number,pitch: number,roll: number): THREE.Matrix4 {
  segment.makeRotationFromEuler(angles.set(-pitch,yaw,roll,'YXZ'));
  offset.copy(point).applyMatrix4(segment);
  segment.setPosition(offset.subVectors(point,offset));
  return segment;
}

/** One draw for the roost, and no wing work outside its view. Shape,
 * position and normal arrays keep their addresses across a takeoff. */
export class LoftView {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardNodeMaterial>;
  private readonly cuts: Cut[];
  private readonly pos: Float32Array;
  private readonly n: Float32Array;
  private readonly sphere: THREE.Sphere;
  private readonly loose?: Vanes;
  constructor(private readonly birds: readonly Pigeon[], at: Vec, drift?: Drift) {
    const loose=this.loose=drift ? new Vanes(drift) : undefined;
    this.cuts = birds.map(pattern);
    const g=new THREE.BufferGeometry();
    const floats=this.cuts.reduce((s,c)=>s+c.pos.length,loose?.floats ?? 0);
    const indices=this.cuts.reduce((s,c)=>s+c.index.length,loose?.indices ?? 0);
    this.pos=new Float32Array(floats);
    this.n=new Float32Array(floats);
    const ink=new Uint8Array(floats);
    const idx=new Uint16Array(indices);
    const vane=new Float32Array(floats/3*4);
    loose?.pattern(vane,ink,idx);
    let next=loose?.indices ?? 0, f=loose?.floats ?? 0;
    for(const c of this.cuts) {
      vane.set(c.surface,f/3*4);
      for(const i of c.index) idx[next++]=f/3+i;
      for(const x of c.ink) ink[f++]=Math.min(255,Math.round(x*255));
    }
    g.setAttribute('aQuill',new THREE.BufferAttribute(vane,4));
    g.setIndex(new THREE.BufferAttribute(idx,1));
    g.setAttribute('color',new THREE.BufferAttribute(ink,3,true));
    g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));
    g.setAttribute('normal',new THREE.BufferAttribute(this.n,3));
    this.sphere=g.boundingSphere=new THREE.Sphere();
    this.mesh=new THREE.Mesh(g,coat());
    this.mesh.name=this.mesh.material.name='Racing pigeons';
    this.mesh.receiveShadow=true;
    this.mesh.position.copy(at);
    this.draw();
  }

  draw(leadOnly=false): void {
    const {pos,n,loose}=this;
    let f=loose?.floats ?? 0;
    this.sphere.makeEmpty();
    if(loose) {
      const g=this.mesh.geometry;
      const start=loose.draw(this.mesh.position,pos,n,this.sphere) ? 0 : loose.indices;
      g.setDrawRange(start,g.index!.count-start);
    }
    for(let q=0;q<this.birds.length;q++) {
      const b=this.birds[q]!, cut=this.cuts[q]!;
      const {pitch,yaw,roll,gaze,peck,spread,phase,stroke,size,tuck}=b;
      const height=.112-b.squat*.023;
      offset.copy(b.at).sub(this.mesh.position);
      this.sphere.expandByPoint(offset);
      if (leadOnly && q>0) continue;
      const ax=offset.x, ay=offset.y, az=offset.z;
      body.makeRotationFromEuler(angles.set(-pitch,yaw,roll,'YXZ'));
      offset.set(0,.112,0).applyMatrix4(body);
      body.setPosition(-offset.x,height-offset.y,-offset.z);
      skull.copy(rotate(hinge.set(0,.149,.065),gaze,-.83*peck-.80*pitch,-roll*.82)).premultiply(body);
      const beat=.19+1.15*stroke*cos(phase);
      const bend=.09+.89*stroke*cos(phase-.87);
      const bc=cos(beat), bs=sin(beat), wc=cos(bend), ws=sin(bend);
      const upstroke = sin(phase), curl=upstroke*.24*stroke;
      for(const part of cut.parts) {
        const wing = part.joint==='left'||part.joint==='right';
        const tail = part.joint==='tail', eye=part.joint==='eye';
        const open=wing ? spread : tail ? b.fan : eye ? b.blink ?? 0 : 0;
        const side=part.joint==='left'?-1:1;
        let frame=body;
        if (part.joint==='head' || eye) frame=skull;
        else if(part.joint==='feet') {
          // Draw up the toes under the body on takeoff, extend them
          // before contact. Standing legs keep their grip through a peck.
          frame=rotate(hinge.set(0,.074,0),yaw,-1.13*tuck,roll*tuck);
          frame.elements[13]+=.028*tuck;
        }
        const m=frame.elements, h=skull.elements;
        const neck=part.joint==='body';
        for(let i=part.start;i<part.end;i+=3) {
          let x=cut.pos[i]!, y=cut.pos[i+1]!, z=cut.pos[i+2]!;
          let nx=cut.norm[i]!, ny=cut.norm[i+1]!, nz=cut.norm[i+2]!;
          if(part.joint==='feet' && b.walk && y<.07) {
            const step=x<0 ? b.walk.negative : b.walk.positive;
            const w=Math.min(1,(.07-y)/.044);
            x+=step.x*w;
            y+=step.y*w;
          }
          if(neck && b.throat>0 && y>.103 && y<.184) {
            const swell=b.throat*Math.max(0,1-Math.abs(y-.144)/.041);
            x*=1+.102*swell;
            z+=.008*swell*Math.max(0,nz);
          }
          if(open>0) {
            let px=cut.open[i]!, py=cut.open[i+1]!, pz=cut.open[i+2]!;
            if(wing) {
              const d=side*px-.028, outer=Math.max(0,d-.130), inner=d-outer;
              const c=outer>0?wc:bc, s=outer>0?ws:bs;
              const depth=py-.132 + pz*curl;
              px=side*(.028+inner*bc+outer*wc-depth*s);
              py=.132+inner*bs+outer*ws+depth*c;
              pz-=outer*.19*Math.max(0,upstroke);
              nx += (-side*s-nx)*open;
              ny += (c-ny)*open;
              nz += (-curl-nz)*open;
            }
            x+=(px-x)*open;
            y+=(py-y)*open;
            z+=(pz-z)*open;
          }
          const j=i+f;
          pos[j]=ax+(m[0]*x+m[4]*y+m[8]*z+m[12])*size;
          pos[j+1]=ay+(m[1]*x+m[5]*y+m[9]*z+m[13])*size;
          pos[j+2]=az+(m[2]*x+m[6]*y+m[10]*z+m[14])*size;
          n[j]=m[0]*nx+m[4]*ny+m[8]*nz;
          n[j+1]=m[1]*nx+m[5]*ny+m[9]*nz;
          n[j+2]=m[2]*nx+m[6]*ny+m[10]*nz;
          if(neck && y>.124) {
            const v=Math.min(1,(y-.124)/.06), w=v*v*(3-2*v);
            for(let d=0;d<3;d++){
              const a=h[d]-m[d], b=h[d+4]-m[d+4], c=h[d+8]-m[d+8];
              pos[j+d]+=(a*x+b*y+c*z+h[d+12]-m[d+12])*size*w;
              n[j+d]+=(a*nx+b*ny+c*nz)*w;
            }
          }
        }
      }
      f+=cut.pos.length;
    }
    this.sphere.radius+=.45;
    for (const key of ['position','normal']) {
      const attr=this.mesh.geometry.getAttribute(key) as THREE.BufferAttribute;
      // Keep a longer pending upload if the camera turned away. Most
      // frames with a visitor need just the first bird's moving sockets.
      if (attr.updateRanges.length===0 || attr.updateRanges[0]!.count<f) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,f);
      }
      attr.needsUpdate=true;
    }
  }

  end():void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
