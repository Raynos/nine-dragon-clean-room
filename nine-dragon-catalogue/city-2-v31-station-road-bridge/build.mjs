import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
import {designs} from './bridge-kit.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {joinMesh}=await mod('src/page/cells.ts');
const {cellMid,boxesByCell}=await mod('src/core/space.ts');
const {showsFar}=await mod('src/far/far.ts');
const dir=process.argv[3],ctx=JSON.parse(readFileSync(join(dir,'bridge-context.json'))),raw=ctx.rawBridge,far=raw.find(b=>b.nth===237789);
assert.equal(far.of,'310');assert.equal(raw.length,31);
const toQ=r=>new THREE.Quaternion(r?.x??0,r?.y??0,r?.z??0,r?.w??1);
const toVec=(...x)=>new THREE.Vector3(...x);
const record=(r,d,p,i)=>{
 const H=[r.hx,r.hy,r.hz];assert.ok(p.lo.every((a,k)=>a>=-1&&a<p.hi[k]&&p.hi[k]<=1));
 const mid=p.lo.map((a,k)=>(a+p.hi[k])*H[k]/2),half=p.lo.map((a,k)=>(p.hi[k]-a)*H[k]/2);
 const c=toVec(...mid).applyQuaternion(toQ(r.rot)).add(toVec(r.x,r.y,r.z));
 const rot=r.rot;
 return {x:c.x,y:c.y,z:c.z,hx:half[0],hy:half[1],hz:half[2],...(rot?{rot}:{}),tone:p.tone,paint:p.paint,of:'310',design:d.id,source:r.nth??r.source,part:i};
};
let instances=[];
for(const r of raw){
 if(!r.near)continue;
 const design=r.nth===2569?designs[0]:r.hy===.36?designs[1]:r.hy===.24?designs[2]:r.hy===.20?designs[3]:null;
 assert.ok(design,r.nth);
 instances.push({design:design.id,original:r});
}
// Shapes.ts joins(); same exact boxes including the southern versus northern orientation.
for(const [z,e] of [[132.25,-1],[140.25,1]])for(let x=168;x<194;x+=4){
 instances.push({design:designs[4].id,original:{x,y:(250.03-4.9+250.03-.5)/2,z:z+.17*e,hx:.16,hy:2.2,hz:.17,rot:e<0?{x:0,y:1,z:0,w:0}:undefined,source:'station-road-bridge/shapes.ts joins x'+x+' z'+z}});
}
assert.equal(instances.length,43);
let parts=[];
for(const inst of instances){
 const d=designs.find(q=>q.id===inst.design);
 parts.push(...d.farParts.map((p,i)=>record(inst.original,d,p,i)));
}
// Prove every vertex remains inside the actual unrefined near member (in its own frame).
// Separately preserve the walk plane and verify candidate y <= existing deck top (250.03).
let fit=[];
for(const inst of instances){
 const r=inst.original, q=toQ(r.rot), inv=q.clone().invert(),H=[r.hx,r.hy,r.hz], bs=parts.filter(p=>p.source===(r.nth??r.source));let high=-Infinity;
 let outside=0;
 for(const b of bs)for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
  const p=toVec(x*b.hx,y*b.hy,z*b.hz).applyQuaternion(toQ(b.rot)).add(toVec(b.x,b.y,b.z)); high=Math.max(high,p.y);
  const local=p.clone().sub(toVec(r.x,r.y,r.z)).applyQuaternion(inv);
  outside=Math.max(outside,...local.toArray().map((a,k)=>Math.abs(a)-H[k]));
 }
 assert.ok(outside<1e-6 && high<=250.03+1e-6,JSON.stringify({r,outside,high}));
 fit.push({source:r.nth??r.source,design:inst.design,maxEscapeM:outside,highestY:high,parts:bs.length});
}
const native=[];
for(const d of designs)for(const tier of ["far","detail"]){
 const [hx,hy,hz]=d.half,src={x:0,y:0,z:0,hx,hy,hz,nth:d.id};
 const boxes=(tier==="far"?d.farParts:d.parts).map((p,i)=>record(src,d,p,i));
 const mesh=joinMesh(boxes,undefined,[0,0,0]);
 native.push({id:d.id,tier,title:d.title,parts:boxes,mesh:serialize(mesh)});
}
function serialize(m){return {at:Array.from(m.at),pos:Array.from(m.pos),nrm:Array.from(m.nrm),idx:Array.from(m.idx),paint:Array.from(m.paint??[])};}
const stockRows=ctx.context.filter(r=>r.row===237789);
assert.equal(stockRows.length,2);assert.equal(stockRows.map(r=>r.cell).sort().join(':'),'6,3,6:7,3,6');
// Native merge uses exact game code. Axis-aligned parts cut at the streaming seam;
// pitched diagonals keep the source cell owner per game boxesByCell semantics.
// Whole assembly art candidate and per-cell output; actual one-near/one-far seam gameplay remains to test.
const byCell=boxesByCell(parts),cellMeshes={};
for(const [id,boxes] of byCell){
 const c=cellMid(id); cellMeshes[id]=serialize(joinMesh(boxes,undefined,[c.x,c.y,c.z])); 
 assert.ok(stockRows.some(r=>r.cell===id),id);
}
const targetCounts=Object.fromEntries(designs.map(d=>[d.id,instances.filter(i=>i.design===d.id).length]));
const candidate=serialize(joinMesh(parts,undefined,[180,247,136]));
assert.ok(candidate.idx.length/3<720);
for(const mesh of [...native.map(n=>n.mesh),candidate,...Object.values(cellMeshes)]){
 assert.ok(mesh.pos.every(Number.isFinite));assert.ok(mesh.idx.every(i=>i>=0&&i<mesh.pos.length/3)); 
 for(let i=0;i<mesh.idx.length;i+=3){const v=(j)=>toVec(...mesh.pos.slice(mesh.idx[j]*3,mesh.idx[j]*3+3));assert.ok(v(i+1).sub(v(i)).cross(v(i+2).sub(v(i))).lengthSq()>1e-12);}
}
writeFileSync(join(dir,'native-models.json'),JSON.stringify({palette:ctx.palette,native,candidate,cellMeshes}));
writeFileSync(join(dir,'placements.json'),JSON.stringify({source:'V3.1 main 1ff66fe; source checked against native packed city pinned 0497260',releaseSHA256:'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c',route:'Station Road to New Tower east bridge',centerline:[[166.05,250.03,136.25],[194.2,250.03,136.25],[210.83,250.03,132.69]],targetFar:far,targetFragments:stockRows,unchangedTurnedSlab:raw.find(r=>r.nth===237786),targetCounts,instances,parts,fit,triangles:{originalFarFragments:24,nativeWholeCandidate:candidate.idx.length/3,byCell:Object.fromEntries(Object.entries(cellMeshes).map(([k,v])=>[k,v.idx.length/3]))},candidateScope:'Art-only far mesh candidate for one opaque source row; no near, colliders, mission, ride, route, game integration or stock turned slab changes; exact native paint indices; cell assignment follows boxesByCell, but live mixed near/far seam not verified.'},null,2)+'\n');
console.log(targetCounts,parts.length,candidate.idx.length/3,Object.fromEntries(Object.entries(cellMeshes).map(([k,v])=>[k,v.idx.length/3])));
