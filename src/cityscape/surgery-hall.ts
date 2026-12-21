import * as T from 'three/webgpu';
import { Fittings as Geo, lettering, metalwork } from './fixtures';
import { cabinets } from '../places/stack/theatre';
import { SURGERY } from '../chapter/surgery';

const bone=0xd9cfab, mint=0x7fb69d, teal=0x275555, red=0xb9361d, soot=0x151e25;
const iron=0x46606a, steel=0x919b94, rubber=0x242828, brass=0x967744;
const ink=[0x872619,0xa07b2d,0x6b9d92,0xf4edcb,0xb39973,0x575946];
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
export function enamel(g:Geo){
  return metalwork(g,new T.MeshStandardMaterial({roughness:.51,metalness:.28,side:T.DoubleSide,vertexColors:true}));
}

// Cabinet backs run only along closed edges of W-hall. The three side
// passages and the full width of the clinic approach remain open.
function medicine(g:Geo,x:number,z:number,yaw:number,k:number) {
  g.at(x,0,z,yaw);
  g.hex(iron).box(2.716,2.987,.322,0,1.52);
  g.hex(teal).box(2.61,1.073,.49,0,.623,.071);
  g.hex(bone).box(2.73,.075,.57,0,1.204,.112);
  g.hex(soot).box(2.596,1.58,.117,0,2.074,.11);
  for(let j=0;j<5;j++){
    for(let i=0;i<4;i++){
      const px=(j-2)*.508,py=.253+i*.241;
      g.hex((i+j+k)%4===1?mint:0x698d81).box(.482,.223,.044,px,py,.326);
      g.hex(brass).box(.207,.076,.029,px,py+.023,.36);
      g.hex(bone).box(.153,.046,.032,px,py+.027,.361);
      g.hex(rubber).box(.104,.029,.064,px,py-.044,.378);
    }
  }
  for(let row=0;row<4;row++){
    const shelf=1.261+row*.398;
    g.hex(steel).box(2.595,.028,.27,0,shelf,.226);
    for(let i=0;i<12;i++){
      const t=(97*i+7*k+31*row)%23, u=(i-5.5)*.201;
      if(t<3)continue;
      const tall=.127+.019*(t%9);
      if(t%3===0){
        g.hex(ink[(t+row)%6]).drum(.071,.071,tall,7,u,shelf+tall*.5,.247);
        g.hex(bone).drum(.073,.073,.081,7,u,shelf+tall*.49,.247);
        g.hex(t>9?brass:red).drum(.062,.062,.038,7,u,shelf+tall+.01,.247);
      }else{
        g.hex(ink[(i+t)%6]).box(.171,tall,.177,u,shelf+tall*.5,.245);
        g.hex(bone).box(.163,.076,.019,u,shelf+.091,.329);
        g.hex(red).box(.108,.013,.014,u,shelf+.107,.335);
      }
    }
  }
  for(const px of [-1.276,0,1.276])g.hex(iron).box(.061,1.769,.079,px,2.097,.358);
  g.pop();
}

function gallery(g:Geo,glass:Geo,x:number,z:number,yaw:number,w:number) {
  g.at(x,0,z,yaw);glass.at(x,0,z,yaw);
  g.hex(iron).box(w,3.117,.243,0,5.44);
  g.hex(rubber).box(w,.517,.445,0,3.72);
  g.hex(steel).box(w,.073,.529,0,3.98);
  g.hex(teal).box(w,.419,.468,0,6.98);
  for(let u=0;u<Math.floor(w/2.21);u++){
    const v=-w/2+1.161+u*2.21;
    const cold=(u*67+Math.floor(x))%5>1;
    glass.color(...(cold?[.28,.71,.73]:[1.21,.91,.52]) as [number,number,number]).box(2.087,2.419,.039,v,5.337,.146);
    for(let j=0;j<15;j++){
      if((j===5||j===6)&&u%3===0)continue;
      const i=.071+(j*31+u*16)%14*.004;
      g.hex(j<5?teal:iron).box(2.087,i,.102,v,4.213+j*.161,.203);
    }
    for(const d of [-1,1])g.hex(soot).box(.062,2.516,.129,v+d*.625,5.34,.234);
    if(u%3){
      g.hex(0x202c30).sphere(.175,v+.17,5.427,.173,8,6,1.175);
      g.hex(0x273638).sphere(.391,v+.15,4.756,.152,9,7,1.326,1,.42);
    }
    g.hex(soot).box(.118,2.795,.167,v-1.079,5.34,.247);
  }
  for(const h of [3.51,7.226])g.hex(h>5?red:brass).drum(.067,.067,w,8,0,h,.343,'x');
  g.pop();glass.pop();
}
function cabinetSigns() {
  const ink=lettering(1536,320,c=>{
    c.fillStyle='#124344';c.fillRect(0,0,1536,320);
    c.strokeStyle='#ecdda7';c.lineWidth=5;c.strokeRect(13,13,1510,294);
    c.fillStyle='#e9dcb6';c.font='bold 148px serif';c.fillText('太 平   手 術 室',190,157);
    c.font='bold 62px sans-serif';c.fillText('TAIPING   /   OPERATING   THEATRE',147,259);
    c.fillStyle='#bd3928';c.fillRect(1347,46,57,155);c.fillRect(1298,95,155,57);
  });
  const name=new T.Mesh(new T.PlaneGeometry(7.36,1.53),ink); name.position.set(42,3.222,-79.015);
  return name;
}
export function surgeryHall(){
  const root=new T.Group(),g=new Geo(),glass=new Geo(), rail=new Geo();
  root.name='Operating theatre • observation galleries';
  for(const side of [-1,1]){

    const x=42+13.617*side,yaw=-Math.PI/2*side;
    gallery(g,glass,x,-66,yaw,27.15);

    const u=42+side*11.29;
    for(const z of [-74.6,-68.6,-61.8,-55.3]){
      g.hex(mint).box(1.247,.024,.061,u,.013,z);
      g.hex(mint).box(.057,.024,2.74,u,.013,z+1.34);
    }
    // Curtain runners, air and oxygen lines with suspension eyes.
    for(const z of [-76,-66,-56]){
      g.hex(steel).tube([V(u,6.19,z),V(u,5.01,z),V(u-2.293*side,5.01,z)],.033);
      for(let i=0;i<6;i++)g.hex(brass).drum(.062,.066,.034,8,u-side*(.1+i*.387),4.946,z,'x');
    }
    for(let i=0;i<3;i++){
      const xs=u-.19*side*i;
      g.hex([red,steel,teal][i]).drum(.063,.063,23.63,8,xs,6.19,-66,'z');
      for(let j=0;j<6;j++)g.hex(iron).drum(.097,.096,.106,8,xs,6.19,-77+j*4.4,'z');
    }
  }
  gallery(g,glass,42,-79.634,0,27.16);
  gallery(g,glass,42,-52.366,Math.PI,27.16);
  cabinets.forEach(([x,z,yaw],i)=>medicine(g,x,z,yaw,i));
  for(let i=0;i<5;i++){
    const z=-77+i*5.42;
    g.hex(iron).box(27.312,.386,.206,42,7.349,z);
    for(const x of [32,37,42,47,52]){
      g.hex(soot).box(3.8,.082,.741,x,7.089,z);
      for(const t of [-.222,.222])rail.color(.69,1.56,1.36).drum(.053,.053,3.575,9,x,7.014,z+t,'x');
    }
  }
  for(const {from} of SURGERY.lanes){
    g.hex(steel).drum(.062,.079,3.387,12,from.x,5.63,from.z);
    g.hex(teal).drum(.172,.126,.273,12,from.x,4.245,from.z);
  }
  for(const r of [4.715,4.974]){
    g.hex(r>4.82?0xc8b68d:mint).tube(Array.from({length:97},(_,i)=>{
      const a=i*Math.PI/48;return V(42+r*Math.sin(a),.008,-69+r*Math.cos(a));
    }),.014,5);
  }
  const light=new T.MeshBasicMaterial({vertexColors:true}),panes=new T.MeshBasicMaterial({vertexColors:true});
  const frame=enamel(g);
  root.add(frame,metalwork(rail,light),metalwork(glass,panes),cabinetSigns());
  return {root, supply(blackout:boolean,urgent:boolean){
    light.color.setScalar(blackout?.018:urgent?.08:1);
    panes.color.setScalar(blackout?.15:urgent?.36:.846);
    (frame.material as T.MeshStandardMaterial).color.setScalar(blackout?.45:.98);
  }};
}
