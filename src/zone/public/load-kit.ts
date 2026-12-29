// Two flush goods hatches and a soft wrapped load. The street stays open to
// the carrier, the player and the cart when a shift takes the hoist out.
import type { Group } from 'three/webgpu';
import { P } from '../../look/hall/paints';
import { blue, bronze, chalk, cream, jade, ochre, red } from './bench';
import type { Draw } from './props';
import { relay } from './load-route';
import type { Vec } from '../../core/hook';

type Make = (name:string, draw:Draw, at:Vec, yaw?:number)=>Group;
export function loadKit(add:Make, freight:boolean){
  const {at,facing,length}=relay(freight), a=at(0,0), cloth=freight?blue:jade;
  const docks=add('bale-hatches',s=>{
    for(const z of [.34,length+.34]){
      s.box([-.929,-.048,z-.314],[.93,-.027,z+.315],P.black);
      for(const side of [-1,1]) {
        const x=.864*side;
        s.box([x-.06,-.047,z-.319],[x+.06,-.015,z+.319],bronze);
        for(const dz of [-.245,.245]) s.tube([[x,-.016,z+dz],[x,-.011,z+dz]],.021,cream,6,true);
        const rail=z+side*.281;
        s.box([-.806,-.046,rail-.019],[.806,-.019,rail+.019],P.red);
      }
      for(let i=0;i<7;i++){
        const x=(i-3)*.214;
        s.box([x-.065,-.027, z-.248],[x+.065,-.021,z+.248],P.wood);
      }
    }
  },a,facing);
  const bar=add('bale-pole',s=>{
    s.tube([[-.894,0,0],[.894,0,0]],.024,P.wood,7,true);
    for(const k of [-1,1]) {
      const x=.55*k;
      s.tube([[x-.245,0,0],[x+.245,0,0]],.029,cream,7,true);
      for(const d of [-.112,.112]) s.tube([[x+d-.019,0,0],[x+d+.019,0,0]],.031,cloth,7,true);
      s.tube([[k*.831,0,0],[k*.876,0,0]],.034,bronze,7,true);
    }
  },a,facing);
  const ties=add('bale-lines',s=>{
    for(const x of [-.176,.176]) for(const k of [-1,1])
      s.tube([[x,0,0],[x,-1,k*.143]],.009,ochre,5);
  },a,facing);
  const load=add('bale',s=>{
    s.box([-.273,-.338,-.154],[.273,0,.154],cloth,{bevel:.029});
    s.box([-.267,-.074,-.151],[.268,-.021,.16],cream,{bevel:.011});
    for (const k of [-1,1]){
      const x=k*.176;
      s.tube([[x,-.008,-.149],[x,-.327,-.153],[x,-.339,.151],[x,-.018,.157],[x,-.003,-.153]],.014,ochre,6);
      s.box([-.083,-.221,k*.159-.006],[.074,-.074,k*.159+.006],chalk);
      for(let j=0;j<3;j++){
        const x=j*.036-.055;
        s.box([x,-.184,k*.166-.004],[x+.02,-.101+j*.007,k*.166+.004],red);
      }
    }
  },a,facing);
  return {docks,bar,ties,load};
}
export type LoadKit=ReturnType<typeof loadKit>;
