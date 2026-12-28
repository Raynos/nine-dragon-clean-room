// Bake a small, flat-shaded, single-material mesh. No textures or third-party assets.
const quads = [
  [[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]],
  [[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]],
  [[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]],
  [[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]],
  [[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,1]],
  [[-1,-1,-1],[-1,1,-1],[1,1,-1],[1,-1,-1]],
];
const NS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const lin = n => n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4;
export function bake(boxes) {
  if(!boxes.length || boxes.length*24 >= 65536) throw new RangeError('Box mesh exceeds index budget');
  const p=[], n=[], c=[], i=[], lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v);
  boxes.forEach(({x,y,z,w,h,d,color,yaw=0,role})=>{
    if (![x,y,z,w,h,d,yaw].every(Number.isFinite) || Math.min(w,h,d)<=0 ||
        !/^#[0-9a-f]{6}$/i.test(color)) throw new TypeError(`Invalid box: ${role}`);
    const rgb = [1,3,5].map(j=>lin(Number.parseInt(color.slice(j,j+2),16)/255));
    const s=Math.sin(yaw),t=Math.cos(yaw), rotate=(a,b,k)=>[a*t-b*s,a*s+b*t,k];
    quads.forEach((face,f)=>{
      const q=p.length/3;
      face.forEach(([a,b,k])=>{
        const xyz=rotate(a*w/2,b*h/2,k*d/2).map((v,j)=>v+[x,y,z][j]);
        xyz.forEach((v,j)=>{lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v)});
        p.push(...xyz); n.push(...rotate(...NS[f]));
        // Tint the underside and ends subtly; leave room for scene lighting.
        c.push(...rgb.map(v=>Math.round(255*v*[.95,.89,1,.61,1,.85][f])));
      });
      i.push(q,q+1,q+2,q,q+2,q+3);
    });
  });
  const position=Float32Array.from(p), normal=Float32Array.from(n);
  // Accessor bounds from actual float32 values.
  lo.fill(Infinity);hi.fill(-Infinity);
  position.forEach((v,i)=>{const j=i%3;lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v)});
  return {position,normal,color:Uint8Array.from(c),index:Uint16Array.from(i),lo,hi};
}
