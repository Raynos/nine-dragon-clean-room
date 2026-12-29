import { Vector3 } from 'three/webgpu';
import type { Live } from '../../../crowd/view';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, WOOD, plain, turned } from '../../../look/things/make';
import type { Scenery } from '../scenery';
import { heard } from './chime';
import { wrist } from './grips';
import { dark, ink, rice, table } from './reed';
import { stops } from './stops';

const arches='the-arches';
const foot={x:stops.copper.x-.816,y:stops.copper.y-.05,z:stops.copper.z+.214};
const old=plain([.049,.187,.158],{wet:.61});
const metal=plain([.752,.242,.107],{wet:.82});
const bowls=[.089,.137,.18] as const;
function ring(s:Shape,x:number,y:number,z:number,r:number,green=false){
  const a=r-.021;
  turned(s,[x,y,z],[[a,0],[r,0],[r,.024],[r-.005,.034],[a,.035],[a,0]],green?old:metal,14);
  s.box([x-.016,y+.022,z+r-.019],[x+.019,y+.037,z+r+.001],green?dark:BRASS);
}
export function copper(street:Scenery){
  const {visit}=street.o;
  street.add(arches,foot,s=>{
    table(s,.72,.698);
    for(let k=0;k<3;k++){
      const x=k*.416-.407;
      const r=bowls[k];
      for(let i=0;i<4-k;i++)ring(s,x,.698+i*.037,0,r,i%2===0);
      for(let i=0;i<=k;i++)s.box([x-.06+i*.034,.652,.294],[x-.04+i*.034,.693,.308],rice);
      // The pole behind the stack gives each ring a stop and a short fall.
      s.tube([[x,.669,.019],[x,.973,.019]],.017,ink,6);
      s.tube([[x,.964,.019],[x,.984,.019]],.023,BRASS,6);
    }
    for(const x of [-.617,.617]){
      s.box([x-.042,.044,-.262],[x+.042,.41,.218],dark);
      s.tube([[x,.553,-.279],[x,.327,.238]],.029,WOOD,6);
    }
    s.box([-.591,.159,-.251],[.581,.21,.232],dark);
    for(let i=0;i<5;i++){
      const x=-.395+i*.213;
      s.tube([[x,.246,-.136],[x+.036,.249,.198]],.069,i%2?old:metal,8,true);
    }
    s.tube([[-.632,.715,.231],[.381,.716,.231]],.014,WOOD,6);
    s.tube([[.329,.734,.227],[.461,.734,.227]],.035,ink,8);
  },{face:90}).name='market/copper';
  for(let k=0;k<3;k++){
    const at={...foot,y:foot.y+.7+(4-k)*.037,z:foot.z-(k*.416-.407)};
    street.add(arches,at,s=>ring(s,0,0,0,bowls[k]),{face:90,change(g,t){
      const strike=heard(visit);
      const u=strike?.k===k?Math.min(1,(t-strike.at)/.84):1;
      const h=Math.sin(5*Math.PI*u)*(1-u);
      g.position.y=at.y+.103*Math.abs(h);
      g.rotation.z=h*.19;
    }}).name='market/ring-'+k;
  }
  const sample=wrist(street,arches,foot,'copper-sample',s=>ring(s,0,-.034,-.071,.08),
    'handL',0);
  const tool=wrist(street,arches,foot,'small-mallet',s=>{
    s.tube([[0,0,.067],[0,0,-.173]],.014,WOOD,6);
    s.tube([[-.047,0,-.17],[.046,0,-.17]],.031,ink,7);
  },'handR');
  const down=new Vector3(0,0,-1),toRim=new Vector3();
  const hold:NonNullable<Live['inHands']>=body=>{
    sample.held(body);tool.held(body);
    toRim.subVectors(sample.prop.position,tool.prop.position);
    tool.prop.quaternion.setFromUnitVectors(down,toRim.normalize());
  };
  return (person:Live|null)=>{
    sample.hide();tool.hide();
    if(person)person.inHands=person.pose==='winds'?hold:undefined;
    return person;
  };
}
