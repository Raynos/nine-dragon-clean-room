import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
import {ASSETS,buildKit,EXISTING_OWNERS,HEAD_ROWS,replacesHead,matrixFor,shouldShow} from './far-engine.mjs';
globalThis.window={location:{search:''}};
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
const mod=p=>import(pathToFileURL(join(root,p)));
const THREE=await mod('src/look/parts/shape.ts').then(()=>import('three/webgpu'));
const where=await mod('src/districts/engine-row/where.ts');
const engine=await mod('src/districts/engine-row/engine.ts');
const beat=await mod('src/districts/engine-row/beat.ts');
const {moving}=await mod('src/districts/engine-row/moving.ts');
const {Shape}=await mod('src/look/parts/shape.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const {Cells}=await mod('src/page/cells.ts');
const {showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const stock=JSON.parse(readFileSync(process.argv[3])),out=process.argv[4];mkdirSync(out,{recursive:true});
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const pack=g=>{
 const p=g.attributes.position.array,i=g.index.array,n=g.attributes.normal,t=g.attributes.aTint.array,s=g.attributes.aSurf.array;
 g.computeBoundingBox();assert.ok(p.every(Number.isFinite)&&i.every(q=>q<g.attributes.position.count));
 return {pos:Array.from(p),index:Array.from(i),norm:Array.from({length:n.count*3},(_,j)=>[n.getX(Math.floor(j/3)),n.getY(Math.floor(j/3)),n.getZ(Math.floor(j/3))][j%3]),tint:Array.from(t),surf:Array.from(s),bounds:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()],triangles:i.length/3};
};
const native=moving(),late=moving(true,true),scene={},catalog=[],transforms=[],proof=[];
for(let i=0;i<where.ENGINES.length;i++){
 const e=where.ENGINES[i],kit=buildKit(Shape,where,engine,beat,e.n),nativeMast=new Shape();engine.mast(nativeMast,e.n,e.id==='five');
 const nativeW=pack(native.movers[i].shape.build()),nearM=pack(nativeMast.build());
 for(const [id,description,role] of ASSETS){
  const mesh=pack(kit[id].build()),key=id==='head-tail'?id+'-'+e.n:id;
  if(!scene[key])scene[key]=mesh;
  const m=new THREE.Matrix4();assert.ok(matrixFor(THREE,where,e,role,native.movers[i],m));transforms.push({engine:e.id,owner:EXISTING_OWNERS[i],module:key,role,matrix:m.toArray()});
  if(i===0)catalog.push({id,description,role,triangles:mesh.triangles,bounds:mesh.bounds,geometryHash:hash([mesh.pos,mesh.index]),file:id+'.glb',placementCount:where.ENGINES.length});
 }
 const seen=stock.context.filter(b=>String(b.of)===EXISTING_OWNERS[i]);assert.equal(seen.length,9);
 assert.equal(seen.filter(b=>replacesHead(b,false,true)).length,1);
 assert.ok(seen.every(b=>!replacesHead(b,true,true)&&!replacesHead(b,false,false)));
 const p0=new THREE.Matrix4(),p1=new THREE.Matrix4();native.movers[i].at(0,p0);late.movers[i].at(0,p1);assert.ok(p0.equals(p1));
 proof.push({id:e.id,owner:EXISTING_OWNERS[i],anchor:[e.x,where.ROAD,e.z],hub:where.by(e,0,where.BEFORE,where.HUB),turn:e.turn,initialPhase:native.wheels[i].turned,pace:native.wheels[i].pace,latePace:late.wheels[i].pace,stockRows:seen.map(b=>b.nth),stockFar:seen.filter(b=>b.far).length,stockPhone:seen.filter(b=>b.phoneFar).length,retained:seen.filter(b=>!replacesHead(b,false,true)).map(b=>b.nth),visualHead:seen.find(b=>replacesHead(b,false,true)).nth,nearTriangles:{mast:nearM.triangles,rotor:nativeW.triangles},nearBounds:{mast:nearM.bounds,rotor:nativeW.bounds}});
}
assert.equal(new Set(catalog.map(x=>x.geometryHash)).size,5);
const before=native.wheels.map(w=>w.turned);native.draw(1);late.draw(1);const after=native.wheels.map(w=>w.turned),lateAfter=late.wheels.map(w=>w.turned);
for(let i=0;i<5;i++){
 const m=new THREE.Matrix4(),src=new THREE.Matrix4();matrixFor(THREE,where,where.ENGINES[i],'rotating',native.movers[i],m);native.movers[i].at(0,src);assert.ok(m.equals(src));
 proof[i].phaseAfter=after[i];proof[i].latePhaseAfter=lateAfter[i];proof[i].phaseDelta=after[i]-before[i];proof[i].rotationMatrixMatchesSource=true;
}
assert.ok(after[0]===before[0]&&after[1]===before[1]&&lateAfter[2]===before[2]&&after[2]>before[2]);
for(const fullDistrictDrawn of [true,false])for(const farCellDrawn of [true,false])for(const fromStock of [true,false])for(const sourceMotionReady of [true,false]){
 const on=shouldShow({fullDistrictDrawn,farCellDrawn,fromStock,sourceMotionReady});assert.equal(on,!fullDistrictDrawn&&farCellDrawn&&fromStock&&sourceMotionReady);
}
// Apply the exact visual predicate to the real cell mesher on these 45 owner
// rows. Cells.make returns the same collision/solid lists for both variants.
const ownerBoxes=stock.context.filter(b=>EXISTING_OWNERS.includes(String(b.of)));
const cells=new Cells({geo:{solids:ownerBoxes,anchors:[],updrafts:[],labels:[],spawn:{x:0,y:0,z:0}},land:null});
const cellChecks=[];
for(const id of cells.ids){
 const old=cells.make(id,b=>!showsFar(b)),newView=cells.make(id,b=>!showsFar(b)||replacesHead(b,false,true)),phone=cells.make(id,b=>!showsFar(b,THIN_PHONE)||replacesHead(b,false,true));
 assert.equal(hash(old.boxes),hash(newView.boxes));assert.equal(hash(old.boxes),hash(phone.boxes));
 const n=old.boxes.filter(b=>replacesHead(b,false,true)).length;
 assert.equal(old.mesh.idx.length-newView.mesh.idx.length,n*36);assert.equal(newView.mesh.idx.length,phone.mesh.idx.length);
 cellChecks.push({cell:id,solidCount:old.boxes.length,solidHash:hash(old.boxes),oldTriangles:old.mesh.idx.length/3,maskedTriangles:newView.mesh.idx.length/3,heads:n});
}
assert.equal(cellChecks.reduce((n,c)=>n+c.heads,0),5);
const receipt={assets:catalog,cellChecks,placements:25,sourceMeshes:5,numberVariants:4,stockRows:45,stockRowsKept:40,headRowsVisualMask:proof.map(p=>p.visualHead),previewAddedTriangles:transforms.reduce((n,t)=>n+scene[t.module].triangles,0),stockHeadTrianglesRemoved:60,motion:proof,warning:'Visual asset candidate. Exact stock far row geometry and native near mover matrix mocked headlessly; no actual game frame, integration timing, GPU benchmark or collision edits.'};
writeFileSync(join(out,'source-native.scene.json'),JSON.stringify({scene,transforms,scans:SCANS}));
writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2));
for(const a of catalog)writeFileSync(join(out,a.id+'.json'),JSON.stringify(scene[a.id==='head-tail'?'head-tail-1':a.id]));
writeFileSync(join(out,'catalogue.json'),JSON.stringify(catalog,null,2));console.log(receipt.assets.map(a=>[a.id,a.triangles]),receipt.previewAddedTriangles,receipt.motion.map(x=>[x.id,x.phaseDelta]));
native.end();late.end();
