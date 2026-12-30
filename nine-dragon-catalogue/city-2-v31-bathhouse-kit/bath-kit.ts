// Opt-in room card art kit for the ten existing bathhouse rooms. Keeps stock Look ids,
// dimensions, usage, room geometry and every card placement/anchor. Native Shape recipes.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import type { Look } from '../../look/things/thing';
import { LOOKS } from '../../look/things/all';
import { BRASS, INOX, ZINC, BLACK, WOOD, PLANK, p, plain, dye, cloth, turned, bowl } from '../../look/things/make';
import type { Piece } from './card';

const cedar = p('wood-planks', [1.34, 1.03, .75], {wet:.37,grime:.42});
const darkCedar = p('wood-dark', [1.55, 1.3, .96], {wet:.48,grime:.5});
const rimWood = p('wood-planks', [1.75, 1.43, 1.03], {wet:.5,grime:.28});
const iron = plain([.115,.13,.135], {metal:.9,wet:.44});
const bronze = plain([.37,.248,.115], {metal:.9,wet:.5});
const olive = plain([.22,.36,.32], {wet:.83});
const tealWater = plain([.036,.13,.118], {wet:1});
const bronzeWear = plain([.61,.45,.22],{metal:.85,wet:.76});
const eps = 1e-5;
type Recipe = Look['draw'];
type Profile = readonly (readonly [number, number])[];
const tau = 2*Math.PI;

// A smooth elliptic band with a continuous cross section: walls, rounded rims,
// hoop edges and bath water use the exact same native source coordinate system.
function ring(s:Shape, rx:number, rz:number, n:number, profile:Profile, mat:Paint) {
  for (let j=0;j<profile.length-1;j++) {
    const [r0,y0]=profile[j]!, [r1,y1]=profile[j+1]!;
    // Normals are computed from the elliptic surface tangent, not from a
    // constant radial ray (necessary for the oblong bath).
    const xyz=(a:number,r:number,y:number):V3=>[rx*r*Math.cos(a),y,rz*r*Math.sin(a)];
    const dr=r1-r0,dy=y1-y0;
    const normal=(a:number):V3=>{
      const x=dy*Math.cos(a)/rx,z=dy*Math.sin(a)/rz, y=-dr;
      const len=Math.hypot(x,y,z)||1;return[x/len,y/len,z/len];
    };
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n, nn=normal(a), nm=normal(b);
      const u0=i/n*Math.PI*(rx+rz),u1=(i+1)/n*Math.PI*(rx+rz);
      const q = [
        s.point(xyz(b,r0,y0),nm,u1,y0,mat),
        s.point(xyz(a,r0,y0),nn,u0,y0,mat),
        s.point(xyz(a,r1,y1),nn,u0,y1,mat),
        s.point(xyz(b,r1,y1),nm,u1,y1,mat),
      ];
      if(r0>eps)s.tri(q[0]!,q[1]!,q[2]!);
      if(r1>eps)s.tri(q[0]!,q[2]!,q[3]!);
    }
  }
}
function bracedStaves(s:Shape,r:()=>number,rx:number,rz:number,h:number,n:number){
  // Dark continuous substrate behind the 2.5mm stave joins; lower bevel
  // and dark interior remain rounded and watertight.
  ring(s,rx,rz,n,[[.875,0],[.90,.025],[.948,h*.7],[.978,h-.026],[.968,h-.006],[.875,h-.006],[.865,h-.04],[.82,.09],[0,.09]],darkCedar);
  const pos=(a:number,R:number,y:number):V3=>[rx*R*Math.cos(a),y,rz*R*Math.sin(a)];
  for(let i=0;i<n;i++){
    const c=dye(cedar,.78+r()*.4), edge=dye(c,.6), a=(i+.032)*tau/n,b=(i+.968)*tau/n;
    const rings:[[number,number],[number,number],[number,number],[number,number]]=[[.903,.018],[.917,.055],[.962,h*.62],[.99,h-.035]];
    for(let j=0;j<rings.length-1;j++){
      const [v,y]=rings[j]!,[vv,yy]=rings[j+1]!;
      s.quad(pos(b,v,y),pos(a,v,y),pos(a,vv,yy),pos(b,vv,yy),c);
      // Recessed seam bevel catches edge light without adding a surface beyond the footprint.
      s.quad(pos(a,v-.012,y),pos(a,v,y),pos(a,vv,yy),pos(a,vv-.012,yy),edge);
      s.quad(pos(b,v,y),pos(b,v-.012,y),pos(b,vv-.012,yy),pos(b,vv,yy),edge);
    }
  }
  // Thick, smooth rounded lip with broad end-grain surface and an inset inner bevel.
  ring(s,rx,rz,n*2,[[.978,h-.055],[.99,h-.045],[.995,h-.019],[.983,h-.005],[.969,h],[.897,h],[.878,h-.01],[.869,h-.025],[.869,h-.044]],rimWood);
  // Two working bands are separate profiles, with visible top/bottom bead.
  for (const [y,radius,wide] of [[.11,.933,.045],[h-.16,.978,.044]] as const){
    ring(s,rx,rz,n*2,[[radius-.015,y-wide/2],[radius,y-wide/2+.006],[radius+.006,y-wide/2+.012],[radius+.006,y+wide/2-.012],[radius,y+wide/2-.006],[radius-.015,y+wide/2]],bronze);
    for (const dy of [-wide/2+.005,wide/2-.008]) ring(s,rx,rz,n*2,[[radius-.002,y+dy],[radius+.007,y+dy+.003],[radius-.002,y+dy+.006]],bronzeWear);
    for(let i=0;i<12;i++){
      const a=(i+.5)*tau/12;
      const q=(R:number,dy:number):V3=>pos(a,R,y+dy);
      s.tube([q(radius-.002,0),q(radius+.013,0)],.0045,bronzeWear,10,true);
    }
  }
}
function water(s:Shape,rx:number,rz:number,h:number,radius:number,col:Paint){
  ring(s,rx,rz,64,[[radius,h],[0,h]],col);
  // Restrained sheen at wetted inner edge; two soft concentric micro-ripples
  // are still flat game art, no claim of fluid dynamics.
  ring(s,rx,rz,64,[[radius*.925,h+.0003],[radius*.967,h+.0003]],plain([.07,.19,.16],{wet:1}));
}
const bath:Recipe=(s,r,[w,d,h])=>{
  bracedStaves(s,r,w/2,d/2,h,44);
  water(s,w/2,d/2,h-.13,.867,tealWater);
};
const hotVat:Recipe=(s,r,[w,d,h])=>{
  // Taller, round, dark copper-band hot water barrel; flat water level matches stock.
  bracedStaves(s,r,w/2-.008,d/2-.008,h,34);
  water(s,w/2-.008,d/2-.008,h-.14,.867,plain([.082,.087,.057],{wet:1}));
  // A broad scoop shaft and softened slotted wooden handle lie across the rim within the old envelope.
  const wood=dye(rimWood,.86);
  s.tube([[-.07,h-.125,.085],[.05,h-.10,.095],[.34,h-.022,.16]],.014,wood,10,true);
  s.box([-.15,h-.132,.04],[-.045,h-.117,.13],wood,{bevel:.005});
};
const trough:Recipe=(s,r,[w,d,h])=>{
  const W=w/2,D=d/2, cut=.052,Y=h-.24, mortar=p('concrete-plain',[1.05,1.05,.99],{wet:.65,grime:.8}), stone=p('concrete-cast',[1.35,1.2,1.02],{grime:.75,wet:.35});
  // Two beveled masonry legs, with seam/recess rather than flat blocks.
  for(const a of [-1,1]){
    const x=a*W*.72;
    for(let i=0;i<3;i++){
      const y=(h-.30)*i/3, y1=(h-.30)*(i+1)/3;
      s.box([x-.074,y,-D+.035],[x+.074,y1-.004,D-.035],dye(stone,.88+r()*.16),{bevel:.01});
    }
    s.box([x-.083,0,-D+.03],[x+.083,.05,D-.03],mortar,{bevel:.009});
  }
  // Continuous bottom and a broad, scored, glazed green apron. Basin cavity remains open.
  s.box([-W,h-.30,-D],[W,Y,D],mortar,{bevel:.014});
  const glaze=dye(olive,1.08), dark=dye(olive,.62);
  for(const a of [-1,1]){
    const x=a*W,z=a*D;
    s.box([a<0?x:x-cut,Y,-D],[a<0?x+cut:x,h-.035,D],glaze,{bevel:.012});
    s.box([-W+cut,Y,a<0?z:z-cut],[W-cut,h-.035,a<0?z+cut:z],glaze,{bevel:.01});
    s.box([a<0?x:x-cut-.004,h-.04,-D],[a<0?x+cut+.004:x,h,D],mortar,{bevel:.008});
    s.box([-W+cut,h-.04,a<0?z:z-cut-.004],[W-cut,h,a<0?z+cut+.004:z],mortar,{bevel:.008});
    // Apron joints and narrow accent tile course, recessed into the footprint.
    const n=6;
    for(let i=0;i<n;i++){
      const xa=-W+cut+(w-2*cut)*i/n+.002,xb=-W+cut+(w-2*cut)*(i+1)/n-.002;
      s.box([xa,Y+.015,a<0?-D+.002:D-.011],[xb,Y+.065,a<0?-D+.011:D-.002],dark,{bevel:.003});
    }
  }
  s.box([-W+cut+.008,Y+.008,-D+cut+.008],[W-cut-.008,Y+.012,D-cut-.008],plain([.028,.07,.06],{wet:1}),{skip:'y'});
  // Overflow and drain are separate pieces; their rims and shadow remain visible.
  turned(s,[0,Y+.011,0],[[.04,0],[.04,.004],[.03,.006],[.018,.005],[.017,0]],INOX,28);
  for(let i=0;i<5;i++){const x=-.014+i*.007; s.box([x-.001,Y+.016,-.016],[x+.001,Y+.018,.016],BLACK);}
  // Low, brass turned tap inside the declared height; recognisable elbow and handle.
  turned(s,[.24,h-.075,-D+.055],[[.03,0],[.027,.015],[.015,.02],[.015,.042]],bronze,20);
  s.tube([[.24,h-.043,-D+.054],[.24,h-.02,-D+.054],[.24,h-.016,-D+.024+.10],[.24,h-.047,-D+.19]],.013,bronzeWear,12,true);
  s.tube([[.20,h-.018,-D+.055],[.28,h-.018,-D+.055]],.008,bronze,12,true);
  bowl(s,[-.19,Y+.015,.006],.094,.045,plain([.53,.57,.52],{wet:.88}),plain([.38,.44,.41],{wet:.96}),24);
};
const benchStone:Recipe=(s,r,[w,d,h])=>{
  const W=w/2,D=d/2, stone=p('paving-granite',[1.44,1.46,1.45],{grime:.54,wet:.35}), edge=p('concrete-plain',[1.35,1.32,1.18],{grime:.5,wet:.4});
  for(const a of [-1,1]){
    const x=a*W*.66;
    s.box([x-.105,0,-D+.035],[x+.105,.075,D-.035],stone,{bevel:.013});
    s.box([x-.077,.07,-D+.065],[x+.077,.34,D-.065],stone,{bevel:.018});
    s.box([x-.11,.32,-D+.036],[x+.11,.37,D-.036],edge,{bevel:.016});
  }
  s.box([-W,.36,-D],[W,.45,D],stone,{bevel:.018,top:edge});
  // Deep stepped back, rounded top cap, scored rectangular stone joints.
  s.box([-W+.03,.45,-D],[W-.03,h-.035,-D+.074],stone,{bevel:.015});
  s.box([-W+.028,h-.047,-D],[W-.028,h,-D+.082],edge,{bevel:.010});
  for(let i=0;i<3;i++){
    const x=-W+(i+.5)*w/3;
    s.box([x-.001,.49,-D+.073],[x+.001,h-.056,-D+.075],dye(stone,.53));
  }
};
const benchSlat:Recipe=(s,r,[w,d,h])=>{
  const W=w/2,D=d/2, seat=.43;
  for(const x of [-W+.11,W-.11]){
    // Bent angle end frames with gusseted corners and cross stretchers.
    s.tube([[x,.027,D-.055],[x,.33,D-.055],[x,.39,D-.095],[x,.39,-D+.038],[x,h-.018,-D+.03]],.023,iron,12,true);
    s.tube([[x,.027,-D+.045],[x,.39,-D+.045]],.023,iron,12,true);
    s.box([x-.032,.0,D-.085],[x+.032,.027,D-.025],iron,{bevel:.004});
    s.box([x-.032,.0,-D+.015],[x+.032,.027,-D+.075],iron,{bevel:.004});
  }
  s.tube([[-W+.11,.19,0],[W-.11,.19,0]],.018,iron,8,true);
  const n=5, width=(d-.06)/n;
  for(let i=0;i<n;i++){
    const z=-D+.03+i*width;
    s.box([-W,seat-.044,z+.004],[W,seat,z+width-.004],dye(cedar,.85+r()*.24),{bevel:.009,top:dye(rimWood,.72+r()*.18)});
    for(const x of [-W+.11,W-.11]) turned(s,[x,seat-.004,z+width/2],[[.008,0],[.008,.003],[.004,.004],[0,.004]],iron,12);
  }
  for(let i=0;i<3;i++){
    const y=.52+i*.085;
    s.box([-W+.005,y,-D],[W-.005,y+.07,-D+.045],dye(cedar,.8+r()*.28),{bevel:.01});
  }
};
const towelRail:Recipe=(s,r,[w,d,h])=>{
  const W=w/2,D=d/2, top=h-.055, x=W-.035;
  for(const a of [-1,1]){
    // Industrial side trestle with capped feet and diagonal brace.
    s.tube([[a*x,.055,-D+.04],[a*x,.055,D-.04]],.021,iron,12,true);
    s.tube([[a*x,.055,0],[a*x,h-.08,0]],.020,INOX,12,true);
    s.tube([[a*x,.08,-D+.06],[a*x,.39,0],[a*x,.08,D-.06]],.016,iron,8,true);
    for(const b of [-1,1]) s.box([a*x-.025,0,b*(D-.04)-.024],[a*x+.025,.055,b*(D-.04)+.024],BLACK,{bevel:.008});
  }
  for(const y of [top,.24]) s.tube([[-x,y,0],[x,y,0]],y===top?.018:.013,INOX,12,true);
  // Timber shelf slats bear on a continuous pair of longitudinal angle rails;
  // short uprights land on the two existing trestle end feet.
  for(const side of [-1,1]){
    const z=side*(D-.04);
    s.tube([[-x,.127,z],[x,.127,z]],.015,iron,12,true);
    for(const a of [-1,1]) s.tube([[a*x,.055,z],[a*x,.127,z]],.013,iron,8,true);
  }
  for(let i=0;i<5;i++){
    const X=-x+.055+i*(2*x-.11)/4;
    s.box([X-.026,.14,-D+.035],[X+.026,.17,D-.035],dye(cedar,.82+(i%2)*.13),{bevel:.004});
  }
  const colors:[[number,number,number],[number,number,number],[number,number,number],[number,number,number]]=[[.45,.41,.31],[.085,.29,.27],[.33,.14,.1],[.37,.35,.26]];
  for(let i=0;i<4;i++){
    const cx=-W+.19+i*.34,Wt=.27+i%2*.026,L=.54+(i%3)*.09,base=plain(colors[i]!,{wet:.08}), stripe=dye(base,.54);
    // True sleeve of cotton over the rail. The semicircular cap connects both
    // hanging sides across the top tube, rather than two floating rectangles.
    cloth(s,(u,v)=>{const a=Math.PI*v;return[cx+(u-.5)*Wt*.97,top-.012+.034*Math.sin(a),.026*Math.cos(a)] as V3;},14,8,base,{wide:Wt,tall:.075});
    // Draped over top tube, with distinct front/back hems; 10x10 native folded cloth grid.
    for(const side of [-1,1]){
      const at=(u:number,v:number):V3=>{
        const t=1-v, fx=(u-.5)*Wt*(.97+.03*t), wave=(.012*Math.sin(u*5*Math.PI+i*.72)+.008*Math.sin(u*9*Math.PI-i+v*2))*t;
        return [cx+fx+Math.sin(t*3+i)*.008*t, top-.012-(L+(side<0?-.09:0))*t+.013*Math.sin(u*Math.PI*5)*t*t, side*(.026+Math.sin(t*Math.PI*.7)*.045+wave)];
      };
      // Separate trim band uses the actual same folded cloth surface with a thin offset.
      cloth(s,at,14,12,base,{wide:Wt,tall:L});
      for(const [lo,hi] of [[.035,.065],[.10,.117]]) cloth(s,(u,v)=>{
        const q=at(u,lo+(hi-lo)*v);return [q[0],q[1],q[2]+side*.005] as V3;
      },14,2,stripe,{wide:Wt,tall:L*(hi-lo),one:true});
    }
  }
};
export const BATH_DESIGNS = {'bath of staves':bath,'coopered vat':hotVat,'stone trough':trough,'stone bench':benchStone,'slatted bench':benchSlat,'clothes rail':towelRail} as const;
export const bathArtEnabled = ():boolean => typeof window!=='undefined' && new URLSearchParams(window.location.search).get('bathArt')==='cedar';
/** Only bathhouse room cards are passed here. Unchanged key/size/use/position. */
export function bathArtPiece(p0:Piece):Piece{
  const old=typeof p0.it==='string'?LOOKS.find(q=>q.name===p0.it):p0.it;
  if(!old)return p0;
  const draw=BATH_DESIGNS[old.name as keyof typeof BATH_DESIGNS];
  return draw ? {...p0,it:{...old,draw}} : p0;
}
