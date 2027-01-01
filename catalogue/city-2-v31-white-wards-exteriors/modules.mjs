// White Wards outer housing, not original blind tower casing.
// +Z outward, metres in actual post-Passages native Front frame.
const C={clay:[.24,.09,.045],copper:[.32,.15,.061],white:[.60,.49,.34],jade:[.072,.21,.18],gray:[.24,.27,.25],black:[.065,.08,.07],stone:[.39,.36,.30]};
const q=(x0,y0,z0,x1,y1,z1,c)=>({lo:[x0,y0,z0],hi:[x1,y1,z1],color:c});
export const DESIGN={
  '01-corner-pier':'Shallow pilaster with contrasting vertical shaft and stone foot/crown',
  '02-storey-beam':'Shallow cast lower-belt beam with stepped shadow lip',
  '03-blind-cassette':'Blind terracotta relief field, raised frame and geometric inset',
  '04-sill-screen':'Vent-look spandrel fascia beneath EXISTING window, no new opening',
  '05-eave-crown':'Stepped ceramic blind-wall crown; no new opening or roof height'
};
const EPS=.005;
export function over(r,s){return r.lo.every((x,i)=>x<s.hi[i]-EPS&&r.hi[i]>s.lo[i]+EPS)}
const hung=b=>b.hung.map(h=>q(b.x+b.wide/2+h.x-h.wide/2-.07,b.y+h.y-.07,-.04,b.x+b.wide/2+h.x+h.wide/2+.07,b.y+h.y+h.high+.07,h.out+.06,C.black));
const hole=b=>{
 if(!b.hole)return null;const h=b.hole;
 let l=b.x+h.x-.055,r=b.x+h.x+h.wide+.055,low=b.y+h.y-.11,high=b.y+h.y+h.high+.055;
 if(b.fill.is==='window'&&b.fill.kind==='shutters'){const e=Math.min(h.wide*.46,(b.wide-h.wide)/2-.04);l-=Math.max(0,e)+.05;r+=Math.max(0,e)+.05;}
 if(b.fill.is==='balcony'){l=Math.min(l,b.x+b.wide*.06-.05);r=Math.max(r,b.x+b.wide*.94+.05);low-=.10;high=Math.max(high,b.y+h.y+1.05);}
 return q(l,low,-.3,r,high,1.22,C.black);
};
export function candidates(f,b){
 const lo=b.x+.05,hi=b.x+b.wide-.05,bt=b.y+.04,top=b.y+b.high-.04,h=b.hole;
 if(b.walk||f.rock||f.before||b.high<.55||b.wide<.65)return [];
 const result=[];const add=(id,far,extra=[])=>{ if([...far,...extra].every(r=>r.hi.every((v,i)=>v-r.lo[i]>.008)))result.push({id,far,near:[...far,...extra]}); };
 // Shallow corner-look stone pilaster inside actual cleared bay. This is a
 // vertical architectural module, not a copy of the previous giant casing jamb.
 if(b.high>1.25){
  let x0,x1,y0=bt+.18,y1=top-.19;
  if(!h&&b.fill.is==='wall'){x0=(lo+hi)/2-.18;x1=(lo+hi)/2+.18;}
  else if(h&&b.fill.is==='window'){let L=b.x+h.x,R=L+h.wide;let left=L-lo,right=hi-R;
    if(left>=right){x0=lo+.17;x1=Math.min(L-.10,x0+.34)}else{x1=hi-.17;x0=Math.max(R+.10,x1-.34)}
    y0=Math.max(y0,b.y+h.y+.03);y1=Math.min(y1,b.y+h.y+h.high-.02);
  }
  if(x0!==undefined&&x1-x0>.18&&y1-y0>.9)add('01-corner-pier',[q(x0,y0,.006,x1,y1,.065,C.gray),q(x0+.035,y0+.09,.066,x1-.035,y1-.09,.12,C.white)], [q(x0,y0,.065,x1,y0+.09,.16,C.stone),q(x0,y1-.09,.065,x1,y1,.16,C.stone)]);
 }
 // A stepped ceramic crown on a real blind bay. The bay is opaque; this is a
 // freestanding visual fascia, not a new aperture or roof height extension.
 if(!h&&b.fill.is==='wall'&&b.high>1.45&&hi-lo>1.05){
  const x=(lo+hi)/2,span=(hi-lo)*.56,y=bt+(top-bt)*.35;
  add('05-eave-crown',[q(x-span/2,y,.006,x+span/2,y+.13,.052,C.black),
     q(x-span*.41,y+.13,.006,x+span*.41,y+.24,.078,C.stone),
     q(x-span*.28,y+.24,.006,x+span*.28,y+.36,.102,C.white)],
    [q(x-span*.20,y+.36,.006,x+span*.20,y+.43,.118,C.jade)]);
 }
 // Offset beam within the clear lower belt of a real window bay; sits above
 // existing floor line without moving a lintel or increasing original roof.
 if(h&&b.fill.is==='window'&&b.y+h.y-bt>.43&&h.wide>.6){
  const l=Math.max(lo+.05,b.x+h.x),r=Math.min(hi-.05,b.x+h.x+h.wide),y=b.y+h.y-.30;
  if(r-l>.55&&y>bt+.024)add('02-storey-beam',[q(l,y,.006,r,y+.085,.075,C.black),
   q(l+.02,y+.085,.006,r-.02,y+.155,.12,C.stone)],[q(l+.04,y+.11,.121,r-.04,y+.15,.17,C.white)]);
 }
 // On a truly blind local bay, the frame sits on real solid wall. Never claim a window.
 if(b.fill.is==='wall'&&!h&&b.high>1.5&&hi-lo>1.05){
  const x0=lo+.16,x1=hi-.16,y0=bt+.24,y1=top-.26;
  const mx=(x0+x1)/2;
  add('03-blind-cassette',[q(x0,y0,.006,x1,y1,.04,C.gray),q(x0+.07,y0+.065,.041,x1-.07,y1-.065,.085,C.clay),q(mx-.047,y0+.09,.086,mx+.047,y1-.09,.12,C.jade)],[q(x0+.09,y0+.13,.086,x1-.09,y0+.19,.125,C.copper),q(x0+.09,y1-.19,.086,x1-.09,y1-.13,.125,C.copper)]);
 }
 // Actual aperture only; no mounting into glass, sill, shutter or balcony zone.
 if(h&&b.fill.is==='window'&&b.y+h.y-bt>.43&&h.wide>.6){
  const x0=Math.max(lo,b.x+h.x),x1=Math.min(hi,b.x+h.x+h.wide),y0=bt+.07,y1=b.y+h.y-.14;
  if(y1-y0>.14&&x1-x0>.5){
   const a=[q(x0,y0,.006,x1,y1,.055,C.jade),q(x0+.025,y0+.035,.056,x1-.025,y0+.085,.11,C.black)];
   const extra=[];for(let y=y0+.12;y<y1-.05;y+=.12)extra.push(q(x0+.04,y,.056,x1-.04,y+.035,.09,C.stone));
   add('04-sill-screen',a,extra);
  }
 }
 return result;
}
export function checks(f,b,c,all,prior,ps){
 const h=hole(b),near=c.near, forbidden=all.flatMap(x=>[hole(x),...hung(x)].filter(Boolean));
 // For adjacent faces and walkable bays we never attach anything within 2.3m
 // vertical travel region. All target bays are non-walk, but check neighboring walk bay above/below.
 for(const r of near){
   if(r.lo[0]<.025||r.hi[0]>f.wide-.025||r.lo[1]<.015||r.hi[1]>f.high-.015||r.lo[2]<.001||r.hi[2]>.22||r.hi[2]>f.reach)return 'native face bounds';
   if(forbidden.some(s=>over(r,s)))return 'aperture/hanger clearances';
   if(all.some(x=>x.walk&&r.lo[0]<x.x+x.wide+.1&&r.hi[0]>x.x-.1&&r.lo[1]<x.y+2.4&&r.hi[1]>x.y-.1))return 'walk clearance';
   if(prior.some(p=>over(r,p)))return 'prior relief overlap';
   if(ps.projects(f,b,r.lo[0]-b.x,r.lo[1]-b.y,r.hi[0]-r.lo[0],r.hi[1]-r.lo[1],r.hi[2]-r.lo[2],r.lo[2]))return 'authored approach';
 }
 return null;
}
