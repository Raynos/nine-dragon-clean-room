import {root} from './hooks.mjs';import {mountRelief} from './mount.mjs';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {pathToFileURL} from 'node:url';import {join} from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const out=process.argv[3],src=JSON.parse(gunzipSync(readFileSync(join(out,'source-native.json.gz')))),d=JSON.parse(gunzipSync(readFileSync(join(out,'placements.json.gz'))));
const {Shape}=await import(pathToFileURL(join(root,'src/look/parts/shape.ts')));
const lookup=new Map([...src.targets,...src.foundations].flatMap(h=>h.fronts.map(f=>[f.id,{h,f}]))),cells=new Map();let mounted=0,failClosed=0;
for(const p of d.fits){
 const {h,f}=lookup.get(p.front),r=f.fragments.find(r=>r.cell===p.cell&&r.row===p.row);assert(r);
 const q={piece:h.piece,row:r.row,cell:r.cell,activeIndex:r.activeIndex,front:f.id,at:f.at,turn:f.turn,sourceSeed:f.seed,stockSeed:r.own,phase:[r.u0,r.u1],sourceCenter:r.center,sourceHalf:r.half,sourceMeshSHA256:r.meshSHA256};
 const shape=cells.get(p.cell)??new Shape();assert(mountRelief(shape,p,q));cells.set(p.cell,shape);mounted++;
 for(const bad of [{...q,stockSeed:(q.stockSeed+1)%256},{...q,activeIndex:q.activeIndex+1},{...q,cell:'9,9,9'},{...q,sourceMeshSHA256:'bogus'},{...q,phase:[q.phase[0],q.phase[1]+1]}]){assert.equal(mountRelief(shape,p,bad),false);failClosed++;}
}
let total=0,checkedVertices=0;const receipts=[];
for(const [cell,shape] of cells){
 const g=shape.build(),idx=g.index.array,pos=g.attributes.position.array;assert(pos.every(Number.isFinite));assert(idx.every(v=>v>=0&&v<g.attributes.position.count)); 
 for(let i=0;i<idx.length;i+=3){const pt=k=>Array.from(pos.slice(idx[k]*3,idx[k]*3+3));const [a,b,c]=[pt(i),pt(i+1),pt(i+2)],u=b.map((v,k)=>v-a[k]),w=c.map((v,k)=>v-a[k]);assert(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-9);}
 total+=idx.length/3;checkedVertices+=g.attributes.position.count;g.computeBoundingBox();
 receipts.push({cell,vertices:g.attributes.position.count,triangles:idx.length/3,indices:idx.length,estimatedJoinedPackedBytesIfConverted:g.attributes.position.count*20+idx.length*4,bounds:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()],sha256:createHash('sha256').update(Buffer.from(pos.buffer)).update(Buffer.from(idx.buffer)).digest('hex')});
}
assert.equal(total,d.summary.farTriangles);assert.equal(mounted,d.summary.candidateModuleInstances);
writeFileSync(join(out,'mounted-receipt.json'),JSON.stringify({mounted,failClosed,actualNativeTriangles:total,checkedVertices,cellBatches:cells.size,scope:'Shape headless grouped mesh proof. Estimated packed bytes hypothetical conversion only; actual A/source material, Whole reservation and far/near residency require integration. No draw/FPS or near transition claim.',receipts},null,2)+'\n');
console.log('verified exact full source fit',mounted,'placements',total,'tris',cells.size,'cell batches');
