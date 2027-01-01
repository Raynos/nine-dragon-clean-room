/** Five genuinely different source-scale folded architecture models.
 * Only render geometry: no lamps, public door, collider, nav or placement mutation.
 */
const M={teal:[.18,.34,.32],rim:[.75,.61,.37],black:[.10,.14,.16],sand:[.72,.60,.43],earth:[.43,.28,.19],patina:[.26,.43,.36],iron:[.17,.24,.26]};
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
 const z=.008;
 const paint=k=>({scan:'plain',tint:M[k],wet:.35,grime:.46});
 // Rail-side architectural palette: fired umber, dark jade, warm sandstone,
 // weathered blue-black steel. Five geometric solid families; no openings.
 if(id==='01-stepped-corbel'){
   // Load-path-like stepped cast corbel, pronounced squared shoulder,
   // tapering downward with a separate horizontal weathering cap.
   s.box([0,0,z],[w,h,d*.19],paint('iron'));
   extrude(s,[[h*.10,d*.19],[h*.92,d*.19],[h*.92,d*.65],[h*.38,d*.65]],0,0,w,'sand','earth');
   s.box([0,h*.64,d*.65],[w,h*.92,d*.91],paint('sand'));
   s.box([0,h*.83,d*.91],[w,h*.94,d],paint('rim'));
 }else if(id==='02-keel-pilaster'){
   // An elongated hexagonal buttress with two contrasting sloping flanks
   // and distinct fixed heel modules; geometry, not just a color strip.
   extrude(s,[[0,z],[w*.49,d],[w*.65,d*.84],[w,z]],1,0,h,'iron','earth');
   s.box([w*.05,0,d*.05],[w*.95,h*.13,d*.72],paint('rim'));
   s.box([w*.05,h*.87,d*.05],[w*.95,h,d*.72],paint('teal'));
 }else if(id==='03-diamond-coffer'){
   // Four facets converge at a recessed diamond relief. Base remains
   // opaque and no dark seam is interpreted as a new habitable aperture.
   s.box([0,0,z],[w,h,d*.24],paint('earth'));
   const xy=[[0,h*.50,d*.26],[w*.50,0,d*.26],[w,h*.50,d*.26],[w*.50,h,d*.26],[w*.50,h*.50,d*.88]];
   convex(s,xy,[[0,1,2,3],[0,4,1],[1,4,2],[2,4,3],[3,4,0]],'sand','teal');
   convex(s,[[w*.35,h*.5,d*.72],[w*.5,h*.32,d*.72],[w*.65,h*.5,d*.72],[w*.5,h*.68,d*.72],[w*.5,h*.5,d]],[[0,3,2,1],[0,1,4],[1,2,4],[2,3,4],[3,0,4]],'iron','rim');
 }else if(id==='04-castellated-fascia'){
   // Three broad cast relief segments bridge an opaque fascia, giving a
   // readable sawtooth shadow field rather than one beam per window.
   s.box([0,0,z],[w,h,d*.22],paint('teal'));
   s.box([0,h*.77,d*.22],[w,h,d*.68],paint('rim'));
   for(let i=0;i<3;i++){
    const l=w*(i/3+.035),u=w*((i+1)/3-.035);
    extrude(s,[[h*.12,d*.22],[h*.88,d*.22],[h*.88,d],[h*.50,d*.72]],0,l,u,'earth','black');
   }
 }else if(id==='05-folded-cassette'){
   // Opposed broad tapered metal wedges, solid centre bed below them.
   // Asymmetric return along the bottom reads as a deep structural belt.
   s.box([0,0,z],[w,h,d*.25],paint('black'));
   extrude(s,[[0,d*.25],[h*.48,d*.25],[h*.48,d*.45],[h*.10,d]],0,0,w,'patina','iron');
   extrude(s,[[h*.54,d*.25],[h,d*.25],[h*.93,d*.82],[h*.54,d*.52]],0,0,w,'teal','rim');
   s.box([w*.10,h*.475,d*.25],[w*.90,h*.54,d*.39],paint('sand'));
 }else throw Error(id);
}
