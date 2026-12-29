// Opposite the green fan. A rail-mounted test bench straddles the cartons
// of radios waiting to go back to their owners. Nothing stands in the lane.
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, ENAMEL, WOOD } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { copper, district, face, ink, lacquer, paper, pin, red } from './gauge';
import { BLADES, blades, fault } from './jobs';
import { at } from './stops';

const start = 6.61, spacing = .516, up = 1.696, depth = 3.233;
const round = (x: number, y: number, z: number, radius: number, n: number) =>
  Array.from({ length:n+1 }, (_,i): V3 => [x+Math.sin(i*2*Math.PI/n)*radius,y+Math.cos(i*2*Math.PI/n)*radius,z]);

function vane(s: Shape, angle: number, z: number, paint: Paint, x = 0, y = 0) {
  const point = (r: number, w: number): V3 => [x+r*Math.sin(angle)+w*Math.cos(angle),y+r*Math.cos(angle)-w*Math.sin(angle),z];
  const a=point(.024,-.016), b=point(.119,-.06), c=point(.149,.018), d=point(.051,.03);
  s.quad(a,b,c,d,paint); s.quad(d,c,b,a,paint);
}

export function rack(s: Shape): void {
  for (const x of [6.36,7.892]) {
    s.box([x-.022,.064,3.485],[x+.02,2.07,3.544],lacquer);
    for (const y of [.31,1.043,1.886]) {
      s.tube([[x,y,3.65],[x,y,3.193],[x,y+.245,3.5]],.014,BRASS,5);
    }
  }
  s.box([6.336,1.073,3.087],[7.916,1.122,3.575],WOOD);
  s.box([6.36,1.181,3.126],[7.897,1.207,3.166],BRASS);
  for (let i=0;i<3;i++) {
    const x=start+i*spacing;
    s.at([x,up,depth],0,()=>{
      s.box([-.227,-.59,.159],[.227,.315,.193],lacquer);
      s.box([-.205,-.271,.129],[.203,.28,.163],paper);
      // A separate dark print on each sheet. On the faulty fan its
      // projecting tip splits from the rest as the breeze catches it.
      for (let j=0;j<4;j++){
        vane(s,j*Math.PI/2,.124,ink,.032,-.042);
        vane(s,j*Math.PI/2,-.033,j===0?copper:lacquer);
      }
      s.tube([[0,0,-.081],[0,0,.176]],.046,BRASS,9,true);
      s.tube(round(0,0,-.045,.19,16),.01,ENAMEL,5);
      for(const side of [-1,1])s.tube([[0,-.548,.086],[side*.198,-.151,.05],[side*.185,0,-.045]],.013,copper,5);
      // Both eyes and fingers can count the raised brass rings.
      for(let j=0;j<=i;j++)s.tube(round((j-i*.5)*.102,-.36,.124,.035,8),.009,pin,4);
      s.box([-.068,-.547,-.113],[.068,-.449,-.082],lacquer);
      s.box([-.05,-.493,-.124],[.05,-.478,-.111],red);
    });
  }
}

export function shadow(street: Scenery): void {
  const base = at(start,depth,up);
  street.add(district,base,s=>{
    // Folded edge on the head itself, with its projected hook on the
    // paper behind. The two move together as the shaft rocks.
    s.tube([[0,.069,-.044],[-.024,.126,-.071],[.013,.151,-.089]],.012,pin,5);
    s.tube([[.033,.01,.116],[.085,.081,.116],[.053,.135,.116]],.016,ink,5);
    s.tube([[.048,.079,.116],[.022,.128,.116]],.013,ink,5);
  },{face,range:21,change(g,t){
    const job=street.life.read(BLADES);
    const settled = !!job?.result && (job.pending || job.news || t-job.updated<blades.again!);
    const turn = (job?.occurrence ?? 1) + (job?.result && !settled ? 1 : 0);
    g.position.z=base.z+spacing*fault(turn);
    const press = street.hand(BLADES);
    g.rotation.z=press ? (press.value-fault(turn))*.37 : Math.sin(t*3.83)*.39;
    if (settled) {
      // The mender gives the trued edge a spin, then the double tip is gone.
      g.rotation.z=-Math.min(1,(t-job!.updated)/2.25)*Math.PI*4;
      return t-job!.updated<2.25;
    }
  }}).name='split shadow';
}
