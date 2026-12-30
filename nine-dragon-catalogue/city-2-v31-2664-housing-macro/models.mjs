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
 if(id==='01-buttress-cap'){
  // Tall folded slab cap, solid wedge edge, opaque vertical face. Sloped
  // upper and lower planes give a three-dimensional shadow band.
  extrude(s,[[0,z],[0,d*.18],[h*.22,d*.67],[h*.44,d],[h*.79,d*.67],[h,z]],0,0,w,'earth','black');
  extrude(s,[[h*.43,d*.49],[h*.43,d*.85],[h*.64,d*.85],[h*.67,d*.49]],0,w*.02,w*.98,'rim');
 } else if(id==='02-post-tension-spine'){
  // Two broad forged webs lean together around an exposed dark central joint;
  // all drawn geometry remains opaque and structural (no fictitious openings).
  extrude(s,[[0,z],[w,z],[w*.92,d*.45],[w*.69,d],[w*.31,d],[w*.08,d*.45]],1,0,h,'iron','rim');
  extrude(s,[[w*.35,d*.79],[w*.65,d*.79],[w*.62,d],[w*.38,d]],1,h*.08,h*.92,'patina');
  s.box([w*.12,0,z],[w*.88,h*.11,d*.65],paint('sand'));
  s.box([w*.12,h*.89,z],[w*.88,h,d*.65],paint('sand'));
 } else if(id==='03-louvered-blind-wall'){
  // Enamel ribs on a solid masonry base. The slats are shallow projecting
  // clay blades, no cutout, with broad panel reading simultaneously.
  s.box([0,0,z],[w,h,d*.27],paint('teal'));
  for(let i=0;i<3;i++){const a=h*(.07+i*.31),b=a+h*.20;
   extrude(s,[[a,d*.27],[a+h*.045,d],[b,d*.79],[b,d*.27]],0,w*.04,w*.96,'patina','sand');
  }
 } else if(id==='04-apron-course'){
  // Broad cast fascia and a pronounced lower chamfer, without changing
  // floor or silhouette. Two horizontal opaque strips form folded gutter.
  extrude(s,[[0,z],[0,d*.18],[h*.21,d*.78],[h*.75,d*.78],[h,d*.27],[h,z]],0,0,w,'teal','iron');
  extrude(s,[[h*.12,d*.39],[h*.12,d*.56],[h*.38,d],[h*.43,d*.56]],0,w*.02,w*.98,'rim');
 } else if(id==='05-banded-ceramic-plate'){
  // Stepped solid pressed panel at an existing blind-wall field; four
  // beveled slopes up to one broad plateau, not a window frame.
  s.box([0,0,z],[w,h,d*.22],paint('iron'));
  const P=[[0,0,d*.22],[w,0,d*.22],[w,h,d*.22],[0,h,d*.22],[w*.12,h*.13,d*.75],[w*.88,h*.13,d*.75],[w*.88,h*.87,d*.75],[w*.12,h*.87,d*.75]];
  convex(s,P,[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]],'sand','earth');
  s.box([w*.16,h*.22,d*.75],[w*.84,h*.35,d],paint('teal'));
  s.box([w*.16,h*.65,d*.75],[w*.84,h*.78,d],paint('teal'));
 } else throw Error(id);
}
