import * as THREE from 'three/webgpu';
import { smooth } from '../../core/rng';
import { attribute, cameraPosition, length, modelWorldMatrixInverse, normalize, positionGeometry, sin, smoothstep, uv, vec2, vec3, vec4 } from '../../look/tsl';
import type { Broth } from './broth';

const RATE=30, COUNT=25;

function mist(){
  const m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide});
  const drop=attribute('aTea','vec4'), air=attribute('aPlume','vec3');
  // The dish may be tipped by either hand. The vapour still rises
  // vertically, so expand in the air and return to the bowl's frame.
  const view=cameraPosition.sub(drop.xyz);
  const across=normalize(vec3(view.z,0,view.x.negate()));
  const P=drop.xyz.add(across.mul(positionGeometry.x).mul(drop.w))
    .add(vec3(0,1,0).mul(positionGeometry.y).mul(drop.w).mul(1.57));
  m.positionNode=modelWorldMatrixInverse.mul(vec4(P,1)).xyz;
  const v=uv().mul(2).sub(1), phase=air.y.toVarying();
  const ripple=sin(v.y.mul(4).add(phase)).mul(.19).add(sin(v.y.mul(9).sub(phase)).mul(.045));
  const r=length(vec2(v.x.mul(1.38).add(ripple),v.y));
  const edge=smoothstep(.075,.996,r).oneMinus();
  m.opacityNode=edge.mul(edge).mul(air.x.toVarying());
  m.colorNode=vec3(.69,.566,.431).mul(air.z.toVarying());
  return m;
}

/** Short-lived parcels of hot air in world metres. Follow the free
 * surface until release, then retain a little of the cup's velocity.
 * Each parcel persists as he lowers the bowl and takes another sip. */
export class Vapour {
  private readonly here=new THREE.Vector3();
  private readonly last=new THREE.Vector3();
  private readonly forward=new THREE.Vector3();
  private readonly born=Array.from({length:COUNT},()=>({
    at:new THREE.Vector3(), velocity:new THREE.Vector3(), serial:-Infinity,
  }));
  private readonly p=new THREE.InstancedBufferAttribute(new Float32Array(COUNT*4),4);
  private readonly air=new THREE.InstancedBufferAttribute(new Float32Array(COUNT*3),3);
  private time=-Infinity;
  readonly mesh=new THREE.Mesh(new THREE.InstancedBufferGeometry(),mist());

  constructor(){
    const g=this.mesh.geometry;
    g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
    g.setIndex([0,1,2,0,2,3]);
    g.setAttribute('aTea',this.p).setAttribute('aPlume',this.air);
    g.instanceCount=COUNT;
    this.mesh.name='Hot broth';
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    this.mesh.renderOrder=4;
  }

  step(t:number,dish:THREE.Object3D,broth:Broth):void{
    const dt=t-this.time;
    if(!dt)return;
    const h=broth.getAttribute('position').getY(0);
    const {here,last,forward}=this;
    here.set(0,h*dish.scale.y,0).applyQuaternion(dish.quaternion).add(dish.position);
    forward.set(0,0,1).applyQuaternion(dish.quaternion);
    // Local +z lifts as the inner edge comes down toward the mouth.
    const draft=Math.max(0,forward.y);
    forward.y=0;
    forward.normalize();
    const cut=dt>.26 || dt<0 || last.distanceToSquared(here)>.32;
    if(cut)last.copy(here);
    const end=Math.floor(t*RATE+1e-6);
    for(let serial=end-COUNT+1;serial<=end;serial++){
      const i=(serial+COUNT)%COUNT, slot=this.born[i];
      const seed=serial*2.39996;
      const age=Math.max(0,t-serial/RATE), a=age*RATE/COUNT;
      const {at,velocity}=slot;
      if(cut || serial!==slot.serial){
        slot.serial=serial;
        at.copy(last).lerp(here,cut ? 1 : 1-age/dt);
        at.x+=.018*Math.sin(seed);
        at.z+=.018*Math.cos(seed);
        velocity.subVectors(here,last).multiplyScalar(cut ? 0 : .14/dt);
        velocity.addScaledVector(forward,.057+.56*draft);
      }
      const drift=.091*(1-Math.exp(-age/.091));
      const curl=age*(.017+.024*a);
      const x=at.x+velocity.x*drift+curl*Math.sin(serial*.53+7*age);
      const y=at.y+velocity.y*drift+age*(.257+.022*Math.cos(seed)-.037*a);
      const z=at.z+velocity.z*drift+curl*Math.cos(serial*.37+5*age);
      this.p.setXYZW(i,x,y,z,.042+.096*a);
      const opacity=.099*smooth(.013,.155,a)*(1-smooth(.23,1,a));
      this.air.setXYZ(i,opacity,seed+age*7,1-.38*a);
    }
    this.p.needsUpdate=this.air.needsUpdate=true;
    this.mesh.visible=true;
    this.time=t;
    last.copy(here);
  }
}
