import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, dyed, p, plain, worn } from '../../../look/things/make';

export const ink = plain([.016,.012,.022], { wet:.18 });
export const old = p('wood-planks', [1.64,1.12,.78], { grime:.43 });
export const red = dyed([.53,.045,.02], { grime:.41, wet:.18 });
export const soot = p('wood-dark', [.87,.72,.63], { grime:.65 });
export const braid = dyed([.72,.35,.074], { grime:.38 });
export const leaf = dyed([.034,.32,.245], { grime:.32 });
export const blue = dyed([.038,.119,.271], { grime:.35 });
export const paper = plain([.88,.73,.49], { grime:.18 });
export const light = plain([1,.65,.29], { glow:.56 });
// The cloth brought out to Station Road still carries the old lamp wash.
export const silk = plain([.69,.44,.24], { glow:.135, grime:.18 });
export const pearl = plain([.86,.9,.93], { wet:.94 });
export const tin = p('metal-flaking', [1.65,1.71,1.67], { wet:.72, grime:.3 });
export const metal = p('metal-flaking', [.37,.26,.17], { wet:.3, grime:.59 });
export const lacquer = (s:Shape,lo:V3,hi:V3) => worn(s,lo,hi,red,old,.009);

// Painted details live on the leaf, even on the back. Convex patterns use
// a fan so the cloth between the spokes is still open air.
export function oval(s: Shape, x:number, y:number, z:number, w:number, h:number, colour:Paint, sides=16) {
  const point = (u:number,v:number) => s.point([x+u*w,y+v*h,z],[0,0,1],u*w,v*h,colour);
  const middle = point(0,0), head = point(1,0);
  let last = head;
  for(let i=1;i<=sides;i++) {
    const a = Math.PI*2*i/sides, next = i===sides ? head : point(Math.cos(a),Math.sin(a));
    s.tri(middle,last,next);
    last = next;
  }
}
export function hoop(s: Shape, x:number, y:number, z:number, r:number, tube:number, paint:Paint, sides=16) {
  s.tube(Array.from({length:sides+1},(_,i) => {
    const a = Math.PI*2*i/sides;
    return [x+r*Math.cos(a),y+r*Math.sin(a),z] as V3;
  }),tube,paint,5);
}
export function hinge(s:Shape,x:number,y:number,z:number) {
  for (const side of [-1,1]) {
    const at=x+side*.065;
    s.box([at-.05,y-.031,z-.008],[at+.05,y+.032,z+.007],BRASS);
    for(const k of [-1,1]) oval(s,at+k*.026,y,z+.008,.008,.008,metal,7);
  }
  s.tube([[x,y-.067,z+.014],[x,y+.065,z+.014]],.013,BRASS,7);
  s.tube([[x,y+.062,z+.014],[x,y+.076,z+.014]],.017,tin,6);
}
export function lid(s:Shape,x:number,y:number,z:number) {
  s.tube([[x,y,z-.029],[x,y,z+.009]],.19,tin,20,true);
  oval(s,x,y,z+.011,.178,.178,pearl,20);
  hoop(s,x,y,z+.012,.177,.012,tin,20);
  hoop(s,x,y,z+.017,.136,.006,BRASS);
  s.tube([[x-.062,y,z+.013],[x-.048,y,z+.057],[x+.049,y,z+.057],[x+.064,y,z+.013]],.016,metal,6);
  for(const k of [-1,1]) oval(s,x+k*.064,y,z+.014,.021,.021,tin);
}
export function board(s: Shape,w:number,h:number,cloth:Paint) {
  const a=w/2,b=h/2;
  lacquer(s,[-a,-b,-.032],[a,b,.025]);
  s.box([-.89*a,-.91*b,.025],[.89*a,.91*b,.034],cloth);
  for (const k of [-1,1]) {
    s.box([k*.89*a-.005,-.896*b,.035],[k*.89*a+.005,.896*b,.041],braid);
    for(const j of [-1,1]) oval(s,k*.935*a,j*.94*b,.026,.012,.012,BRASS,8);
  }
  s.tube([[-a*.81,-b*.76,-.038],[.81*a,.76*b,-.038]],.018,old,5);
  for(const k of [-1,1]) s.tube([[k*a*.81,-b*.8,-.036],[k*a*.81,b*.8,-.036]],.018,old,5);
}
export function puppet(s:Shape,x:number,y:number,z:number,kind:number) {
  // A cap, prominent nose, carrying shoulder and the two joints of a wrist.
  const d=kind===1?-1:1;
  oval(s,x,y+.11,z,.073,.085,ink);
  oval(s,x+.07*d,y+.1,z,.018,.015,ink,8);
  oval(s,x,y+.166,z,.105,.016,ink);
  oval(s,x-.029*d,y+.19,z,.055,.048,kind===1?red:ink);
  oval(s,x+.03*d,y+.13,z+.002,.009,.009,paper,8);
  s.quad([x-.093,y-.136,z],[x+.069,y-.136,z],[x+.056,y+.052,z],[x-.035,y+.055,z],ink);
  s.tube([[x,y+.017,z],[x+.117*d,y-.05,z],[x+.167*d,y+.04,z]],.016,ink,5);
  for(const [u,v] of [[.117,-.05],[.162,.037]]) oval(s,x+u*d,y+v,z+.017,.011,.011,braid,8);
  for(const k of [-1,1]) s.tube([[x+k*.033,y-.115,z],[x+k*.062,y-.245,z],[x+k*.062+.044*d,y-.248,z]],.017,ink,5);
  if(kind===0) {
    s.tube([[x+.168,y+.02,z],[x+.128,y+.177,z]],.006,leaf,5);
    oval(s,x+.12,y+.196,z,.018,.036,ink);
  }
}
export function umbrella(s:Shape,y:number,z:number) {
  s.tube([[-.039,y-.165,z],[-.034,y-.182,z],[0,y-.182,z],[0,y+.197,z]],.008,ink,6);
  for(let i=0;i<6;i++) {
    const at = (j:number) => -.211+.422*j/6, arc = (j:number) => .15-.092*(j-3)**2/9;
    s.quad([at(i),y+.015,z],[at(i+1),y+.015,z],[at(i+1),y+arc(i+1),z],[at(i),y+arc(i),z],i%2?red:ink);
    s.tube([[0,y-.04,z],[at(i),y+.018,z]],.004,ink,4);
  }
}
