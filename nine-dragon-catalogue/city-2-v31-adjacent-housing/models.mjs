/** Five genuinely different source-scale folded architecture models.
 * Only render geometry: no lamps, public door, collider, nav or placement mutation.
 */
const M={teal:[.13,.23,.21],rim:[.48,.38,.23],black:[.07,.09,.09],sand:[.48,.37,.30],earth:[.27,.20,.16],patina:[.18,.33,.27],iron:[.10,.15,.15]};
const sub=(a,b)=>a.map((n,i)=>n-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const unit=a=>a.map(x=>x/Math.hypot(...a)); const average=a=>a[0].map((_,i)=>a.reduce((n,v)=>n+v[i],0)/a.length);
function convex(s,points,faces,tone,subtone=tone){
 const center=average(points);
 for(let i=0;i<faces.length;i++){
  let f=faces[i].map(i=>points[i]);
  let n=cross(sub(f[1],f[0]),sub(f[2],f[0]));
  if(dot(n,sub(average(f),center))<0){f=f.reverse();n=cross(sub(f[1],f[0]),sub(f[2],f[0]));}
  n=unit(n); const dye=M[i<2?subtone:tone], paint={scan:'plain',tint:dye,wet:.35,grime:.65};
  const vertex=f.map(a=>s.point(a,n,a[(Math.abs(n[0])>.6?1:0)],a[(Math.abs(n[1])>.6?2:1)],paint));
  for(let j=1;j<vertex.length-1;j++)s.tri(vertex[0],vertex[j],vertex[j+1]);
 }
}
function extrude(s,poly,axis,from,to,tone,subtone=tone){
 const n=poly.length, xyz=(a,x)=>axis===0?[x,a[0],a[1]]:[a[0],x,a[1]];
 const pts=poly.map(a=>xyz(a,from)).concat(poly.map(a=>xyz(a,to)));
 const faces=[Array.from({length:n},(_,i)=>i),Array.from({length:n},(_,i)=>i+n)];
 for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([i,j,j+n,i+n]);}
 convex(s,pts,faces,tone,subtone);
}
export function model(s,id,w,h,d){
 const z=.006;
 if(id==='01-belt-ledge'){
  extrude(s,[[0,z],[0,d*.48],[h*.32,d],[h*.72,d],[h,d*.55],[h,z]],0,0,w,'teal','rim');
 } else if(id==='02-braced-corner'){
  extrude(s,[[0,z],[w,z],[w*.94,d*.43],[w*.58,d],[w*.16,d*.78]],1,0,h,'iron','patina');
 } else if(id==='03-solid-service-panel'){
  // Opaque blind-bay cast rect and three angled raised flutes. None is a hole.
  s.box([0,0,z],[w,h,d*.29],{scan:'plain',tint:M.earth,grime:.6});
  for(let j=0;j<3;j++){
   const a=w*(.08+j*.31),b=a+w*.20;extrude(s,[[a,d*.29],[b,d*.29],[b-w*.035,d],[a+w*.035,d]],1,h*.10,h*.90,'sand','rim');
  }
 } else if(id==='04-stepped-crown'){
  // Two physically distinct stacked mouldings; top stays below measured roof.
  extrude(s,[[0,z],[0,d*.50],[h*.31,d*.80],[h*.43,d*.80],[h*.48,z]],0,0,w,'teal','iron');
  extrude(s,[[h*.48,z],[h*.48,d*.68],[h*.63,d],[h*.83,d],[h,d*.55],[h,z]],0,0,w,'rim','sand');
 } else if(id==='05-drip-hood'){
  // Broad sloped solid rainshed, not a glowing sign or fake window.
  extrude(s,[[0,z],[h*.46,d],[h*.70,d],[h,z]],0,0,w,'patina','iron');
 } else throw Error(id);
}
