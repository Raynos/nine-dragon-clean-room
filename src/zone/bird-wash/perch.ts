// The bird has a footing. Turn just the head at the neck, leaving the claws
// on the crosspiece. All coordinates here face out of the closed wall.
import type { Shape, V3 } from '../../look/parts/shape';
import { ball, BLACK, bowl, BRASS, can, cloth, DARK, plain, soft, turned, WOOD } from '../../look/things/make';
import { cane, circle, cream, glaze, grain, hemp, indigo, pi, plum, straw } from './materials';

const yellow = plain([1, .74, .057]), wing = plain([.66, .31, .016]);
export const perch = [.13, 2.016, .25] as const;
export const neck = [perch[0] + .028, perch[1] + .084, perch[2] + .014] as const;

export function head(s: Shape) {
  ball(s, [0,.013,0], .034, yellow, 10, 1.06);
  for(const z of [-1,1]) {
    ball(s, [.014,.021,.028*z], .0075, BLACK, 6);
    ball(s, [.016,.024,.034*z], .0024, cream, 4);
  }
  s.tube([[.029,.011,0],[.045,.009,0]], .009, wing, 5, true);
  s.tube([[.04,.01,0],[.054,.005,0]], .0045, plum, 4, true);
}

function onStick(s: Shape) {
  s.tube([[0,0,-.173],[0,0,.173]], .011, cane, 6);
  for(const z of [-.016,.016]) {
    s.tube([[.024,.007,z],[-.009,.01,z],[-.015,.002,z]], .0033, wing, 4);
    s.tube([[0,.01,z],[-.007,.043,z]], .0035, wing, 4);
  }
  for(const z of [-.009,.009]) s.tube([[-.03,.047,z],[-.104,.022,z*1.7]], .012, wing, 4, true);
  soft(s, [0,.024,0], [.104,.077,.068], yellow, 0, 10, 1.85);
  for(const z of [-1,1]) {
    soft(s, [-.016,.043,.027*z], [.086,.041,.025], wing, 0, 7, 1.9);
    s.tube([[-.059,.044,.032*z],[.002,.069,.04*z]], .004, yellow, 4);
  }
}

function cage(s: Shape) {
  // Pierced bottom, a close basket weave at the drain and a removable pan.
  const base = 1.865;
  turned(s,[0,base,0],[[0,0],[.158,0],[.177,.029],[.177,.058],[.164,.061],[.155,.01],[0,.01]],cane,22);
  circle(s,[0,base+.061,0],.173,.009,plum,22);
  for(let i=0;i<24;i++) {
    const a = (i + .25) * pi / 12, x = Math.sin(a), z = Math.cos(a);
    s.tube([[.171*x,1.92,.171*z],[.166*x,2.218,.166*z],[.136*x,2.278,.136*z],
      [.073*x,2.321,.073*z],[.024*x,2.339,.024*z]], i%6===0 ? .006 : .0037, i%3===1 ? cane : straw, 4);
  }
  for(const [y,r] of [[1.94,.171],[2.198,.167],[2.22,.165],[2.28,.136]] as const)
    circle(s,[0,y,0],r,.006,y===2.22 ? plum : hemp,24);
  turned(s,[0,2.315,0],[[.024,0],[.037,.023],[.021,.043],[0,.043]], BRASS, 10);
  // The small bottom loop catches the open end of the hook on the crossbar.
  s.tube(Array.from({length:13},(_,i):V3=>[.037*Math.sin(i*pi/6),2.39+.036*Math.cos(i*pi/6),0]),.007,BRASS,6);
  s.tube([[0,2.4,.033],[0,2.389,.019],[0,2.389,-.016],[0,2.406,-.026],
    [0,2.55,-.026],[0,2.567,0],[0,2.557,.028],[0,2.496,.028]],.009,DARK,6,true);
  s.at([0,perch[1],0],0,()=>onStick(s));
  bowl(s,[.087,1.938,.025],.048,.049,glaze,cream,9);
  can(s,[.087,1.967,.025],.036,.01,grain,9);
  s.tube([[.09,1.943,.026],[.174,1.943,.026]],.009,BRASS,4);
}

// Fold one corner back. The dark turned edge, patches and eyelets sit on
// the same pleats as the face so they remain in contact seen up the stair.
function lining(s: Shape) {
  const fold = (u:number,v:number):V3 => [
    -.91 + u*1.84 - (1-v)**2*.11,
    .71 + v*1.75 - (1-v)*(.029*Math.cos(u*21)+.09*u),
    .068 + (.023-.009*v)*Math.cos(u*46 + (1-v)**2*1.13),
  ];
  cloth(s,fold,34,7,cream,{wide:1.84,tall:1.75});
  const band=(a:number,b:number,c:number,d:number,cols:number,rows:number,q=indigo)=>{
    cloth(s,(u,v)=>{
      const [x,y,z]=fold(a+u*(b-a),c+v*(d-c));
      return [x,y,z+.009];
    },cols,rows,q,{one:true,wide:(b-a)*1.84,tall:(d-c)*1.75});
  };
  band(.002,.998,0,.08,34,1);
  band(.002,.998,.103,.119,34,1,plum);
  band(.004,.061,.08,1,3,7);
  band(.931,.993,.08,1,3,7);
  band(.092,.205,.165,.29,6,2,straw);
  for (let i=0;i<7;i++) {
    const [x,y,z]=fold(.099+i*.016,.267);
    s.tube([[x,y,z+.01],[x+.014,y+.004,z+.014]],.003,cream,3);
  }
  for(let i=0;i<7;i++) {
    const [x,y,z]=fold(.07+i*.144,1);
    s.tube([[x,y-.024,z+.012],[x,2.521,.111],[x,2.562,.068],[x,y,z-.01]],.012,i===1?plum:indigo,5);
  }
}

export function eave(s: Shape) {
  for(const x of [-1.07,1.11]) {
    s.box([x-.049,-.012,.014],[x+.049,2.629,.112],WOOD,{bevel:.009});
    s.box([x-.059,-.008,.008],[x+.059,.175,.122],DARK,{bevel:.007});
    s.tube([[x,2.204,.073],[x,2.507,.271]],.033,cane,5,true);
    s.box([x-.058,2.457,.061],[x+.058,2.495,.326],DARK,{bevel:.006});
    s.tube([[x,2.425,.307],[x,2.59,.307]],.016,BRASS,6,true);
    s.tube([[x,2.58,.31],[x-.082,2.592,.304]],.008,plum,5,true);
  }
  s.tube([[-1.12,2.523,.077],[1.12,2.523,.077]],.032,WOOD,7,true);
  // The two upright pins can be lifted free to take the crossbar inside.
  s.tube([[-1.19,2.528,.25],[1.232,2.528,.25]],.037,cane,10,true);
  for(const x of [-1.12,-1.085,-.97,.045,.18,1.042,1.079,1.114])
    s.tube([[x,2.528,.25],[x+.024,2.528,.25]],.041,x<1?hemp:plum,8);
  lining(s);
  s.at([perch[0],0,perch[2]],0,()=>cage(s));
}
