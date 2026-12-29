// Use the same two branches for the carriers, the rims and the drive.
// In the frame of the lining the axes face +z, the carrier climbs on +x.
import type { Shape, V3 } from '../../look/parts/shape';
import { ball, BRASS, can, cloth, DARK, INOX, turned, WOOD } from '../../look/things/make';
import { cane, circle, copper, cream, glaze, grain, hemp, indigo, pi, plum, straw } from './materials';
import { lift, local, rail } from './site';

const { z:x, head, foot, radius:r } = lift;
const z = -lift.x - 1.7;
const arc = (y:number,sign:number) => Array.from({length:17},(_,i):V3=>[
  x + Math.cos(pi*i/16)*r, y + sign*Math.sin(pi*i/16)*r, z,
]);

function plinth(s: Shape) {
  // A brass fork holds the brake wire away from the cloth. The remnants
  // of the jam will land in the open tray below this red toggle.
  s.box([.925,.95,.073],[1.192,1.34,.115],indigo,{bevel:.008});
  for(const q of [.985,1.164])s.tube([[q,.966,.104],[q,1.307,.127]],.018,BRASS,6,true);
  s.tube([[1.117,1.152,.129],[1.046,1.234,.169],[.967,1.23,.187]],.031,plum,8,true);
  s.tube([[1.113,1.15,.09],[1.113,1.15,.183]],.043,BRASS,9,true);
  s.tube([[1.07,1.19,.131],[1.065,2.29,.143],[1.152,2.375,.147],[x,foot,.151]],.009,INOX,5);
  s.box([.9,.6,.083],[1.18,.632,.246],WOOD,{bevel:.004});
  for(const q of [.9,1.162])s.box([q,.627,.094],[q+.02,.709,.246],cane);
  s.box([.903,.624,.235],[1.181,.679,.252],glaze);
  for(let i=0;i<4;i++) {
    const y=1.43+i*.056;
    s.tube([[1.095,y,.113],[1.132,y+.007,.113]],.004,cream,4);
  }
  s.tube([[1.116,2.366,.147],[x,foot,.146]],.045,WOOD,6,true);
  s.tube([[1.103,2.05,.065],[1.762,foot,.145]],.032,copper,6);
  // The lower guide is shrouded, with the rope coming out at the top.
  s.tube([[x,foot,.14],[x,foot,.329]],.044,BRASS,8,true);
  for(const side of [-1,1]) {
    const a=z+.041*side;
    s.tube([[x,foot,a],[x,foot,a+.026*side]],r-.001,DARK,18,true);
    s.tube([[x,foot,a],[x,foot,a+.031*side]],r*.71,glaze,16,true);
  }
}

function stays(s: Shape) {
  const [u,y,w] = local(rail);
  s.at([u,y,w],-72.43,()=>{
    s.box([-.41,-.044,-.051],[.41,.037,.052],WOOD,{bevel:.007});
    for(const q of [-.317,.292]){
      s.box([q-.046,-.11,-.064],[q+.046,.056,.066],copper,{bevel:.009});
      can(s,[q,.054,.001],.028,.038,BRASS,6);
    }
  });
  for(const k of [-1,1]) {
    const c:V3=[u+k*.094,y+.046,w+k*.293], b:V3=[x,head,z+.074*k];
    s.tube([c,[u-.154,head-.04,w+k*.293],b],.045,DARK,6,true);
    s.tube([c,[x+.31,head-.018,z-.14+.15*k]],.026,copper,5);
    s.box([x-.047,head-.076,z+.074*k-.018],[x+.061,head+.061,z+.074*k+.021],glaze,{bevel:.006});
  }
  s.tube([[x,head,z-.134],[x,head,z+.134]],.029,BRASS,8,true);
  // Someone bound the lifted end with the same indigo edging as the wash.
  const a:V3=[u-.151,head-.053,w+.287];
  s.tube([a,[a[0]-.113,head-.047,a[2]+.02]],.054,indigo,7,true);
  cloth(s,(i,j)=>[a[0]-.1+.092*i-.031*Math.sin(j*5),a[1]-(1-j)*.306,a[2]-.046*Math.sin(j*3+i)],
    3,5,cream,{stripes:indigo,wide:.09,tall:.3});
}

export function line(s: Shape) {
  plinth(s);
  stays(s);
  s.tube([...arc(head,1),...arc(foot,-1).reverse(),[x+r,head,z]],.014,hemp,6);
}

export function drive(s: Shape) {
  for(const k of [-.017,.017]) {
    const rim = (a:number):V3 => [Math.cos(a)*.17,Math.sin(a)*.17,k];
    s.tube(Array.from({length:21},(_,i)=>rim(i*pi/10)),.019,BRASS,6);
  }
  for(let i=0;i<6;i++){
    const a=i*pi/3;
    s.tube([[0,0,0],[Math.cos(a)*.171,Math.sin(a)*.171,0]],.018,i===2?plum:cane,6,true);
  }
  s.tube([[0,0,-.045],[0,0,.045]],.058,copper,10,true);
}

// A grip on each strand just above its lower tangent. The empty pannier
// hangs outboard so an inspecting player can see the bottom through it.
function grip(s:Shape,k:number){
  can(s,[0,.135,0],.036,.109,copper,8);
  for (const h of [.14,.217])circle(s,[0,h,0],.036,.008,BRASS,8);
  s.tube([[0,.187,0],[k*.111,.186,0],[k*.143,.162,0]],.023,WOOD,6,true);
}

export function empty(s:Shape) {
  grip(s,1);
  s.at([.296,0,0],0,()=>{
    turned(s,[0,-.095,0],[[0,0],[.134,0],[.137,.018],[0,.018]],cane,16);
    for(let i=0;i<14;i++){
      const a=i*pi/7, dx=Math.sin(a),dz=Math.cos(a);
      s.tube([[dx*.13,-.092,dz*.13],[dx*.183,.095,dz*.183]],.009,straw,4);
    }
    for(const h of [-.081,-.037,.019,.054,.094])circle(s,[0,h,0],.13+(h+.09)*.28,.009,h>.08?plum:hemp);
    s.tube([[-.174,.078,0],[-.149,.156,0],[0,.218,0],[.148,.156,0],[.175,.078,0]],.014,cane,6,true);
    cloth(s,(u,v)=>[.152-.064*(1-v)+u*.102,.092-.22*(1-v),.091+.049*Math.sin(3*v+u)],
      4,5,cream,{stripes:plum,wide:.1,tall:.22});
  });
}

export function ballast(s:Shape) {
  grip(s,-1);
  s.tube([[-.14,.172,0],[-.136,.075,0]],.017,BRASS,6);
  turned(s,[-.136,-.098,0],[[0,0],[.072,.012],[.087,.139],[.031,.179],[0,.19]],copper,10,
    { paints:[DARK,glaze,BRASS,DARK] });
  circle(s,[-.136,.024,0],.083,.011,indigo,10);
}

export function jam(s:Shape) {
  for(let i=0;i<24;i++){
    const x=.066*Math.sin(i*1.231), y=.009+.021*Math.cos(i*3.52)**2, z=.033*Math.sin(i*1.98);
    if (i%3===0)ball(s,[x,.009,z],.013,grain,4,.76);
    else s.tube([[x-.009,0,z],[x+.009,y,z-.007]],.007,i%3===1?grain:cane,4,true);
  }
}

export const axle = [x,head,z] as const;
