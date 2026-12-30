/** Five genuinely different source-scale folded architecture models.
 * Only render geometry: no lamps, public door, collider, nav or placement mutation.
 */
const M={basalt:[.20,.25,.24],ash:[.32,.37,.34],clay:[.66,.34,.24],clayLight:[.82,.48,.31],clayDark:[.38,.19,.15],copper:[.18,.39,.35],tealDark:[.08,.22,.21],tealLight:[.28,.50,.42],ivory:[.78,.69,.51],stone:[.49,.44,.32],gold:[.72,.47,.22],iron:[.13,.20,.20]};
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
 const box=(lo,hi,c)=>s.box(lo,hi,{scan:'plain',tint:M[c],wet:.22,grime:.45});
 if(id==='01-charred-stone-plinth'){
  // Broad battered footwall; solid chamfered section, with two raised ashlar bands.
  extrude(s,[[0,z],[0,d*.70],[h*.11,d*.78],[h*.90,d*.47],[h,d*.22],[h,z]],0,0,w,'basalt','iron');
  for(const y of [.32,.68])extrude(s,[[y*h,d*.52],[(y+.025)*h,d],[(y+.105)*h,d],[(y+.13)*h,d*.52]],0,w*.045,w*.955,'ash','basalt');
 }else if(id==='02-terracotta-rainscreen'){
  // Clay slip facade: five wide staggered wedge panels on a dark solid bed.
  box([0,0,z],[w,h,d*.26],'clayDark');
  for(let row=0;row<3;row++){
   let y0=h*(row/3+.028), y1=h*((row+1)/3-.028);
   let seams=row===1?[0,.29,1]:[0,.68,1];
   for(let i=0;i<2;i++){
    let a=w*(seams[i]+.026),b=w*(seams[i+1]-.026);
    extrude(s,[[y0,d*.26],[y0,d*.70],[y1,d],[y1,d*.26]],0,a,b,i===row%2?'clayLight':'clay','clayDark');
   }
  }
 }else if(id==='03-oxidized-folded-service'){
  // Solid opaque large service band; repeated asymmetric folds, not louvers/doors.
  box([0,0,z],[w,h,d*.26],'tealDark');
  for(let j=0;j<4;j++){
   const a=w*(j/4+.027),b=w*((j+1)/4-.027),k=a+(b-a)*.72;
   extrude(s,[[a,d*.26],[b,d*.26],[b,d*.61],[k,d],[a,d*.56]],1,h*.035,h*.965,j%2?'copper':'tealLight','iron');
  }
 }else if(id==='04-chevron-pier'){
  // Solid broad mineral spandrel; two raised, oblique triangular prism ribs.
  box([0,0,z],[w,h,d*.24],'stone');
  function wedge(P){
   const p=P.map(([x,y])=>[x*w,y*h,d*.24]).concat(P.map(([x,y])=>[x*w,y*h,d]));
   convex(s,p,[[0,1,2],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]],'ivory','stone');
  }
  wedge([[.05,.06],[.47,.52],[.05,.88]]);
  wedge([[.95,.12],[.95,.94],[.53,.48]]);
 }else if(id==='05-roof-cornice-field'){
  // Full-height roofward stepped blind-field termination, under original roof.
  extrude(s,[[0,z],[0,d*.43],[h*.48,d*.43],[h*.48,z]],0,0,w,'iron','tealDark');
  extrude(s,[[h*.48,z],[h*.48,d*.6],[h*.77,d*.67],[h*.77,z]],0,0,w,'copper','iron');
  extrude(s,[[h*.77,z],[h*.77,d],[h*.9,d],[h,d*.63],[h,z]],0,0,w,'gold','stone');
 }else throw Error(id);
}
