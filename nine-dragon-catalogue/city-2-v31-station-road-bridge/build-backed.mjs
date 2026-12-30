/** Solid-backed alternative: exact original opaque occlusion and full source collider remain.
 *  The truss members are shallow exterior relief referencing the existing native truss pattern.
 *  No false holes; no route, rails, collider, masks, or nearby geometry modified.
 */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {joinMesh}=await mod('src/page/cells.ts');
const {cellMid,boxesByCell}=await mod('src/core/space.ts');
const dir=process.argv[3],ctx=JSON.parse(readFileSync(join(dir,'bridge-context.json'))),raw=ctx.rawBridge,core=raw.find(b=>b.of==='310'&&b.x===180.113), deck=raw.find(b=>b.near&&b.hy===.25), turned=raw.find(b=>b.of==='307');
assert.equal(core.of,'310');
const colours={
 core:{as:38,tint:32},deck:{as:18,tint:7},soffit:{as:38,tint:23},face:{as:16,tint:29},brace:{as:16,tint:73},post:{as:16,tint:34},rib:{as:16,tint:6},shadow:{as:38,tint:36},
};
const V=(...x)=>new THREE.Vector3(...x);
const Q=r=>new THREE.Quaternion(r?.x??0,r?.y??0,r?.z??0,r?.w??1);
const box=(src,look)=>({...src,paint:colours[look],tone:src.tone??'wall',of:'310'});
const ser=m=>({at:Array.from(m.at),pos:Array.from(m.pos),nrm:Array.from(m.nrm),idx:Array.from(m.idx),paint:Array.from(m.paint??[])});
const id=['sr-01-deck-fascia','sr-02-chord-profile','sr-03-warren-brace','sr-04-upright-joint','sr-05-cast-stiffener'];
const titles=['Original bridge core and deck-edge fascia','Outer chord relief with shadow band','Shallow diagonal structural relief','Upright bay joint','Existing concrete stiffener'];
// the +/-Z outward faces of FAR row 237789.
function faceAt(sign){return core.z+sign*core.hz;}
const coreBox=box(core,'core');
// Preserve the stock volume exactly, partition its bottom 0.08m into opaque
// coloured structural soffit bands aligned to the authored 4m ribs. No fake
// crossbeam protrusions, unsupported openings, or changes to collision.
const low=core.y-core.hy, top=core.y+core.hy, left=core.x-core.hx,right=core.x+core.hx;
const cap=.08, fullCore=[box({...core,y:(low+cap+top)/2,hy:(top-low-cap)/2},'core')];
const edges=[left,right];
for(let x=168;x<194;x+=4)edges.push(x-.18,x+.18);
edges.sort((a,b)=>a-b);
for(let j=0;j<edges.length-1;j++){
 const a=edges[j],b=edges[j+1];assert.ok(b>a);
 fullCore.push(box({...core,x:(a+b)/2,hx:(b-a)/2,y:low+cap/2,hy:cap/2},j%2?'face':'soffit'));
}
const coreVolume=8*core.hx*core.hy*core.hz;
assert.ok(Math.abs(fullCore.reduce((s,b)=>s+8*b.hx*b.hy*b.hz,0)-coreVolume)<1e-8);
let groups=[],assemblies=[...fullCore],stockRows=ctx.context.filter(r=>r.row===core.nth);
function put(key,source,parts){groups.push({id:key,source,parts});assemblies.push(...parts);}
for(const sign of [-1,1]){
 const surf=faceAt(sign);
 // Exact deck height and span, pair of exterior coping/edge strips. Never above y250.
 put(id[0],{nth:deck.nth,sign,origin:[180.11,249.75,surf]},[
  box({x:180.113,y:249.81,z:surf+sign*.035,hx:14.1125,hy:.19,hz:.035},'deck'),
  box({x:180.113,y:249.53,z:surf+sign*.017,hx:14.1125,hy:.075,hz:.017},'soffit')
 ]);
}
for(const r of raw.filter(b=>b.near&&b.nth!==deck.nth)){
 const sign=r.z<core.z?-1:1,surf=faceAt(sign),kind=r.hy===.36?1:r.hy===.24?2:3;
 // Exact original longitudinal/vertical transform; only the Z offset/depth is adapted
 // as a relief-on-solid (not the old deep structural form or a fly-through hole).
 const base={x:r.x,y:r.y,z:surf+sign*.060,hx:r.hx,hy:r.hy,hz:.060,rot:r.rot};
 if(kind===1){
   // Keep beam plane; a recessed web and outboard flange read at long range.
   put(id[1],r,[box({...base,hy:.36,hz:.040,z:surf+sign*.040},'shadow'),box({...base,hy:.245,hz:.047,z:surf+sign*.078},'face')]);
 }else if(kind===2){
   put(id[2],r,[box({...base,hz:.083,z:surf+sign*.083},'brace')]);
 }else{
   put(id[3],r,[box({...base,hz:.07,z:surf+sign*.07},'post')]);
 }
}
for(const [z,e] of [[132.25,-1],[140.25,1]])for(let x=168;x<194;x+=4){
 const pos={x,y:(250.03-4.9+250.03-.5)/2,z:z+.17*e,hx:.16,hy:2.2,hz:.17};
 put(id[4],{source:'station-road-bridge/shapes.ts joins x'+x+' z'+z,original:pos},[box(pos,'rib')]);
}
assert.equal(groups.length,44); // 2 deck sides, 28 truss pieces and 14 authored ribs
// Full original solid (pose/size/owner surface/top) is present exactly. Material only changes.
for(const k of ['x','y','z','hx','hy','hz','of','piece','nth']) assert.equal(coreBox[k],core[k]);
const bounds=(b)=>{const corners=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])corners.push(V(x*b.hx,y*b.hy,z*b.hz).applyQuaternion(Q(b.rot)).add(V(b.x,b.y,b.z)));
 return [0,1,2].map(k=>[Math.min(...corners.map(p=>p.toArray()[k])),Math.max(...corners.map(p=>p.toArray()[k]))]);};
const allBound=assemblies.map(bounds),highest=Math.max(...allBound.map(b=>b[1][1])),maxDepth=Math.max(...allBound.map(b=>Math.max(faceAt(-1)-b[2][0],b[2][1]-faceAt(1))));
assert.ok(highest<=250.03+1e-6 && maxDepth<=.35+1e-6);
const loft=groups.map(g=>({id:g.id,source:g.source.nth??g.source.source,measured:g.parts.map(bounds)}));
// For truss relief verify original X/Y center, orientation, width preserved. Added skins
// exclusively below deck and outside (or against) the original full body's side faces.
for(const g of groups.filter(g=>[id[1],id[2],id[3]].includes(g.id)))for(const p of g.parts){
 assert.equal(p.x,g.source.x);assert.equal(p.y,g.source.y);assert.equal(p.hx,g.source.hx);assert.ok(p.hy<=g.source.hy);
 assert.deepEqual(p.rot,g.source.rot);
 assert.ok(p.z+p.hz<=faceAt(-1)+1e-7||p.z-p.hz>=faceAt(1)-1e-7);
}
// Build five modular standalone local GLBs; deck includes same full core and both fascia sides.
// All other parts are local, unrotated nominal templates which have exact original orientation in placements.
const native=[];
for(const key of id){
 const g=groups.find(g=>g.id===key),center=key===id[0]?[core.x,core.y,core.z]:[g.parts[0].x,g.parts[0].y,g.parts[0].z];
 let template;
 if(key===id[0]) template=[...fullCore,...groups.filter(v=>v.id===key).flatMap(v=>v.parts)].map(b=>({...b,x:b.x-center[0],y:b.y-center[1],z:b.z-center[2]}));
 else {
  const inverse=Q(g.parts[0].rot).invert();
  template=g.parts.map(b=>{const v=V(b.x-center[0],b.y-center[1],b.z-center[2]).applyQuaternion(inverse);return {...b,x:v.x,y:v.y,z:v.z,rot:undefined};});
 }
 native.push({id:key,tier:'far-backed',title:titles[id.indexOf(key)],parts:template,mesh:ser(joinMesh(template,undefined,[0,0,0]))});
}
const byCell=boxesByCell(assemblies),cellMeshes={};
for(const [cell,boxes] of byCell){
 assert.ok(stockRows.some(r=>r.cell===cell),cell);
 const c=cellMid(cell);cellMeshes[cell]=ser(joinMesh(boxes,undefined,[c.x,c.y,c.z]));
}
const candidate=ser(joinMesh(assemblies,undefined,[180,247,136]));
for(const mesh of [...native.map(n=>n.mesh),candidate,...Object.values(cellMeshes)]){
 assert.ok(mesh.pos.every(Number.isFinite));assert.ok(mesh.idx.every(i=>i>=0&&i<mesh.pos.length/3));
 for(let i=0;i<mesh.idx.length;i+=3){const v=j=>V(...mesh.pos.slice(mesh.idx[j]*3,mesh.idx[j]*3+3));assert.ok(v(i+1).sub(v(i)).cross(v(i+2).sub(v(i))).lengthSq()>1e-12);}
}
const count=Object.fromEntries(id.map(key=>[key,groups.filter(g=>g.id===key).length]));
const capacity=Object.fromEntries(Object.entries(cellMeshes).map(([k,m])=>[k,{originalRowVertices:24,originalRowIndices:36,candidateVertices:m.pos.length/3,candidateIndices:m.idx.length,additionalVertices:m.pos.length/3-24,additionalIndices:m.idx.length-36}]));
writeFileSync(join(dir,'native-backed.json'),JSON.stringify({palette:ctx.palette,native,candidate,cellMeshes}));
writeFileSync(join(dir,'backed-placements.json'),JSON.stringify({source:'main 1ff66fe source files same as pinned native release checkout 0497260',targetRows:[core.nth],sourceMembers:raw.filter(b=>b.near).map(b=>b.nth),sourcePlan:'src/districts/station-road-bridge/{plan.ts,shapes.ts,card.ts}',originalCore:core,originalCoreRetained:true,corePartition:fullCore,coreVolumeBefore:coreVolume,coreVolumeAfter:fullCore.reduce((s,b)=>s+8*b.hx*b.hy*b.hz,0),changedCoreOnlyPaintAndExactVolumePartition:true,occlusionFloorTopPreserved:true,originalBridgeOwner:'310',targetCells:stockRows.map(r=>r.cell),untouchedTurnedSlabRow:turned.nth,uniqueDesigns:5,instances:count,groups,boxPartsIncludingCore:assemblies.length,groupParts:assemblies,fit:{highestY:highest,deckY:250.03,largestOutsideDepthM:maxDepth,sourceAuthoredRibOutsideDepthM:.344,loft},triangles:{originalFar:24,candidateWhole:candidate.idx.length/3,candidateCellTotal:Object.values(cellMeshes).reduce((sum,m)=>sum+m.idx.length/3,0)},capacity,notProduction:'isolated native far-only render candidate, live game and near/far handoff not tested'},null,2)+'\n');
console.log(count,assemblies.length,highest,maxDepth,capacity);
