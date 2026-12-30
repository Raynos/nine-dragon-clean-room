import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { Cut } from './feathers';
import type { Pigeon } from './flight';

const {sin,cos} = Math;
const cache = new Map<number,Cut>();
function pattern(b: Pigeon): Cut {
  const key=b.ring?-1:b.coat;
  let cut=cache.get(key);
  if (!cut) cache.set(key,(cut=new Cut(b.coat,b.ring)));
  return cut;
}
const body = new THREE.Matrix4(), segment = new THREE.Matrix4();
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
  constructor(private readonly birds: readonly Pigeon[], at: Vec) {
    this.cuts = birds.map(pattern);
    const g=new THREE.BufferGeometry();
    const floats=this.cuts.reduce((s,c)=>s+c.pos.length,0);
    const indices=this.cuts.reduce((s,c)=>s+c.index.length,0);
    this.pos=new Float32Array(floats);
    this.n=new Float32Array(floats);
    const ink=new Uint8Array(floats);
    const idx=new Uint16Array(indices);
    let next=0, f=0;
    for(const c of this.cuts) {
      for(const i of c.index) idx[next++]=f/3+i;
      for(const x of c.ink) ink[f++]=Math.min(255,Math.round(x*255));
    }
    g.setIndex(new THREE.BufferAttribute(idx,1));
    g.setAttribute('color',new THREE.BufferAttribute(ink,3,true));
    g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal',new THREE.BufferAttribute(this.n,3).setUsage(THREE.DynamicDrawUsage));
    this.sphere=g.boundingSphere=new THREE.Sphere();
    this.mesh=new THREE.Mesh(g,new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide,roughness:.73,vertexColors:true}));
    this.mesh.name=this.mesh.material.name='Racing pigeons';
    this.mesh.receiveShadow=true;
    this.mesh.position.copy(at);
    this.draw();
  }

  draw(): void {
    let f=0;
    const {pos,n}=this;
    this.sphere.makeEmpty();
    for(let q=0;q<this.birds.length;q++) {
      const b=this.birds[q]!, cut=this.cuts[q]!;
      const {pitch,yaw,roll,gaze,peck,spread,phase,stroke,size,tuck}=b;
      const height=.112-b.squat*.023;
      offset.copy(b.at).sub(this.mesh.position);
      this.sphere.expandByPoint(offset);
      const ax=offset.x, ay=offset.y, az=offset.z;
      body.makeRotationFromEuler(angles.set(-pitch,yaw,roll,'YXZ'));
      offset.set(0,.112,0).applyMatrix4(body);
      body.setPosition(-offset.x,height-offset.y,-offset.z);
      const beat=.19+1.15*stroke*cos(phase);
      const bend=.09+.89*stroke*cos(phase-.87);
      const bc=cos(beat), bs=sin(beat), wc=cos(bend), ws=sin(bend);
      const upstroke = sin(phase), curl=upstroke*.24*stroke;
      for(const part of cut.parts) {
        const wing = part.joint==='left'||part.joint==='right';
        const tail = part.joint==='tail';
        const open=wing ? spread : tail ? b.fan : 0;
        const side=part.joint==='left'?-1:1;
        let frame=body;
        if (part.joint==='head'||part.joint==='neck') {
          const head=part.joint==='head';
          const a = head ? 1 : .53;
          const nod=(peck*.89+.76*pitch+.055*b.squat)*a;
          frame=rotate(hinge.set(0,.146,.049),gaze*a,-nod,-roll*.76*a).premultiply(body);
        } else if(part.joint==='feet') {
          // Draw up the toes under the body on takeoff, extend them
          // before contact. Standing legs keep their grip through a peck.
          frame=rotate(hinge.set(0,.074,0),yaw,-1.13*tuck,roll*tuck);
          frame.elements[13]+=.028*tuck;
        }
        const m=frame.elements;
        for(let i=part.start;i<part.end;i+=3) {
          let x=cut.pos[i]!, y=cut.pos[i+1]!, z=cut.pos[i+2]!;
          let nx=cut.norm[i]!, ny=cut.norm[i+1]!, nz=cut.norm[i+2]!;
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
        }
      }
      f+=cut.pos.length;
    }
    this.sphere.radius+=.45;
    this.mesh.geometry.attributes.position.needsUpdate=true;
    this.mesh.geometry.attributes.normal.needsUpdate=true;
  }

  end():void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
