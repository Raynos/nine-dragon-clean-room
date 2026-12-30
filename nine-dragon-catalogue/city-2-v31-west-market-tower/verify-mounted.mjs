import {root} from './hooks.mjs';import {mountRelief} from './mount.mjs';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {pathToFileURL} from 'node:url';import {join} from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const out=process.argv[3],src=JSON.parse(gunzipSync(readFileSync(join(out,'source-native.json.gz')))),d=JSON.parse(gunzipSync(readFileSync(join(out,'placements.json.gz'))));
const {Shape}=await import(pathToFileURL(join(root,'src/look/parts/shape.ts')));
const lookup=new Map(src.targets.flatMap(h=>h.fronts.map(f=>[f.id,{h,f}]))),cells=new Map();let mounted=0,failClosed=0;
for(const p of d.fits){
 const {h,f}=lookup.get(p.front),r=h.rows[0], b=f.bays.find(b=>b.col===p.bay[0]&&b.row===p.bay[1]&&b.x===p.bounds[0]&&b.y===p.bounds[1]);assert(b);
 const q={piece:h.piece,row:r.row,cell:r.cell,front:f.id,at:f.at,turn:f.turn,sourceSeed:f.seed,sourceBaySeed:b.seed,sourcePieceIndex:r.pieceIndex,sourceCenter:r.center,sourceHalf:r.half,sourceRot:r.rot,sourcePaint:r.paint,bounds:[b.x,b.y,b.wide,b.high]};
 const shape=cells.get(p.cell)??new Shape();assert(mountRelief(shape,p,q));cells.set(p.cell,shape);mounted++;
 assert.equal(mountRelief(shape,p,{...q,sourceSeed:(q.sourceSeed+1)%256}),false);failClosed++;
 assert.equal(mountRelief(shape,p,{...q,sourcePieceIndex:q.sourcePieceIndex+1}),false);failClosed++;
 assert.equal(mountRelief(shape,p,{...q,sourceCenter:[q.sourceCenter[0]+.01,...q.sourceCenter.slice(1)]}),false);failClosed++;
}
let total=0,checkedVertices=0;const receipts=[],render=[];
for(const [cell,shape] of cells){
 const g=shape.build(),idx=g.index.array,pos=g.attributes.position.array;assert(pos.every(Number.isFinite));assert(idx.every(v=>v>=0&&v<g.attributes.position.count)); 
 for(let i=0;i<idx.length;i+=3){const pt=k=>Array.from(pos.slice(idx[k]*3,idx[k]*3+3));const [a,b,c]=[pt(i),pt(i+1),pt(i+2)],u=b.map((v,k)=>v-a[k]),w=c.map((v,k)=>v-a[k]);assert(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-9);}
 total+=idx.length/3;checkedVertices+=g.attributes.position.count;g.computeBoundingBox();
 render.push({cell,position:Array.from(pos),index:Array.from(idx),tint:Array.from(g.attributes.aTint.array)});
 receipts.push({cell,vertices:g.attributes.position.count,triangles:idx.length/3,attributeBytes:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,a.array.byteLength])),indexBytes:idx.byteLength,totalRawShapeBufferBytes:Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,idx.byteLength),bounds:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()],sha256:createHash('sha256').update(Buffer.from(pos.buffer)).update(Buffer.from(idx.buffer)).digest('hex')});
}
assert.equal(total,d.summary.farTriangles);assert.equal(mounted,d.summary.candidateModuleInstances);
writeFileSync(join(out,'mounted-receipt.json'),JSON.stringify({mounted,failClosed,actualNativeTriangles:total,checkedVertices,cellBatches:cells.size,scope:'Shape headless grouped mesh proof. Not mounted in live FarView/Whole; no draw/FPS or near-transition claim.',receipts},null,2)+'\n');
writeFileSync(join(out,'native-scene.json.gz'),gzipSync(JSON.stringify({source:src.source,rows:render}),{level:9}));
console.log('verified exact full source fit',mounted,'placements',total,'tris',cells.size,'cell batches');
