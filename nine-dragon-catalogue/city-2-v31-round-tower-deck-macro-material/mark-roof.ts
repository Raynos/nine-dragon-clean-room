/** Prototype FAR-only exact top marker. The host must verify the pinned city +
 * main revision before enabling, and pass exactly stock accepted boxes in
 * Cells.make order. This module never writes stock geometry or paint.
 * Float32 scalar marker aligns every Whole add/update to 4-byte offsets.
 */
export function markRoofMacro(mesh:any,active:any[],cell:string,expected:any[],joinMesh:any,{enabled,far,pin}:{enabled:boolean,far:boolean,pin:string}) {
 const marker=new Float32Array(mesh.pos.length/3);
 if(!enabled||!far||pin!=='3770d6fb25b4782e8dafec6c715f1bead824e91c')return marker;
 const fits=new Map(expected.filter(r=>r.cell===cell).map(r=>[r.row,r]));
 if(!fits.size)return marker;
 const equal=(a:ArrayLike<number>,b:ArrayLike<number>)=>a.length===b.length&&Array.from(a).every((x,i)=>x===b[i]);
 const same=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
 for(let i=0;i<active.length;i++) {
  const b=active[i],r:any=fits.get(b.nth);if(!r)continue;
  if(b.piece!==r.pieceIndex||b.inside||b.hull||b.was||b.near||b.since||!same([b.x,b.y,b.z],r.center)||!same([b.hx,b.hy,b.hz],r.half)||!same(b.rot??null,r.rot)||!same(b.paint,r.paint))continue;
  const abs=joinMesh([b],undefined,[0,0,0]);
  if(!equal(abs.pos,r.nativeMesh.pos)||!equal(abs.nrm,r.nativeMesh.nrm)||!equal(abs.idx,r.nativeMesh.idx)||!equal(abs.paint,r.nativeMesh.paint))continue;
  const local=joinMesh([b],undefined,mesh.at),base=i*24;
  if(!equal(mesh.pos.subarray(base*3,base*3+72),local.pos)||!equal(mesh.nrm.subarray(base*4,base*4+96),local.nrm)||!mesh.paint||!equal(mesh.paint.subarray(base*3,base*3+72),local.paint))continue;
  const index=mesh.idx.subarray(i*36,i*36+36);
  if(index.length!==36||!Array.from(index).every((x,j)=>x-base===local.idx[j]))continue;
  const tops=new Set<number>();for(const tri of r.nativeMesh.top)for(const v of tri)tops.add(v);
  if(tops.size!==4||!Array.from(tops).every(v=>local.nrm[v*4+1]===127&&Math.abs(local.pos[v*3+1]+mesh.at[1]-250)<1e-4))continue;
  for(const v of tops)marker[base+v]=1;
 }
 return marker;
}
