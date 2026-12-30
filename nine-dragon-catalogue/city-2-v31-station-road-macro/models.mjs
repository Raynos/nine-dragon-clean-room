const colors={sand:[.58,.41,.25],stone:[.38,.23,.14],deep:[.105,.20,.22],patina:[.22,.36,.37],tile:[.32,.13,.075],amber:[.61,.30,.15],ivory:[.53,.49,.40],mortar:[.29,.30,.26],green:[.135,.265,.21],copper:[.39,.30,.16]};
const sub=(a,b)=>a.map((n,i)=>n-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const unit=a=>a.map(x=>x/Math.hypot(...a)); const average=a=>a[0].map((_,i)=>a.reduce((n,v)=>n+v[i],0)/a.length);
function solid(s,points,faces,mat,edge=mat){
 const ctr=average(points);
 for(let i=0;i<faces.length;i++){
  let f=faces[i].map(j=>points[j]),n=cross(sub(f[1],f[0]),sub(f[2],f[0]));
  if(dot(n,sub(average(f),ctr))<0){f.reverse();n=cross(sub(f[1],f[0]),sub(f[2],f[0]));}
  n=unit(n); const dye=colors[i===0||i===1?edge:mat],paint={scan:'plain',tint:dye,grime:.54,wet:.20};
  const vi=f.map(a=>s.point(a,n,a[(Math.abs(n[0])>.6?1:0)],a[(Math.abs(n[1])>.6?2:1)],paint));
  for(let j=1;j<vi.length-1;j++)s.tri(vi[0],vi[j],vi[j+1]);
 }
}
function extrude(s,poly,axis,from,to,mat,edge=mat){
 const n=poly.length, xyz=(a,x)=>axis===0?[x,a[0],a[1]]:[a[0],x,a[1]];
 const pts=poly.map(a=>xyz(a,from)).concat(poly.map(a=>xyz(a,to)));
 const faces=[Array.from({length:n},(_,i)=>i),Array.from({length:n},(_,i)=>i+n)];
 for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([i,j,j+n,i+n]);}solid(s,pts,faces,mat,edge);
}
export function model(s,id,w,h,d){
 const z=.006;
 if(id==='01-plinth')extrude(s,[[0,z],[0,d],[h*.65,d*.75],[h,d*.43],[h,z]],0,0,w,'sand','stone');
 else if(id==='02-buttress')extrude(s,[[0,z],[w,z],[w,d*.4],[w*.75,d],[w*.25,d],[0,d*.4]],1,0,h,'deep','patina');
 else if(id==='03-transfer')extrude(s,[[0,z],[0,d*.33],[h*.28,d*.85],[h*.54,d],[h*.82,d*.5],[h,d*.35],[h,z]],0,0,w,'tile','amber');
 else if(id==='04-lattice'){
  s.box([0,0,z],[w,h,d*.38],{scan:'plain',tint:colors.mortar,grime:.65});
  const nx=w>1.5?3:(w>.6?2:1);
  for(let j=0;j<nx;j++){const x=w*j/nx,W=w/nx;extrude(s,[[x+W*.035,d*.3],[x+W*.965,d*.3],[x+W*.86,d],[x+W*.14,d]],1,h*.035,h*.965,'ivory','mortar');}
 } else if(id==='05-cap'){
  extrude(s,[[0,z],[0,d*.42],[h*.18,d*.8],[h*.54,d*.8],[h*.58,z]],0,0,w,'green','copper');
  extrude(s,[[h*.58,z],[h*.58,d*.56],[h*.70,d],[h*.88,d],[h,d*.55],[h,z]],0,0,w,'green','copper');
 } else throw Error(id);
}
