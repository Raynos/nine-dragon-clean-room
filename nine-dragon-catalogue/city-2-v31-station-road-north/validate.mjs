import {root,commit,dependencies} from './hooks.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';
import {gunzipSync,gzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const [source,fitFile,out]=process.argv.slice(3);
const d=JSON.parse(gunzipSync(readFileSync(source))),q=JSON.parse(gunzipSync(readFileSync(fitFile)));
const mod=p=>import(pathToFileURL(join(root,p)));
const {Passages}=await mod('src/fronts/passages.ts');const {roomOfRow}=await mod('src/zone/city/cuts.ts');const {EVERY}=await mod('src/zone/city/district.ts');const {joinMesh}=await mod('src/page/cells.ts');
const cuts=JSON.parse(execFileSync('git',['-C',root,'show',commit+':src/zone/city/cuts/878defec.json'],{encoding:'utf8',maxBuffer:32*1024*1024})).map(roomOfRow);
const sills=EVERY.flatMap(c=>(c.interiors??[]).map(s=>({card:c.id,partOf:c.partOf??null,...s})));const ps=new Passages(cuts,sills);
const by=new Map(d.rows.map(r=>[JSON.stringify([r.row,r.cell,r.piece,r.center]),r]));const fronts=new Map(d.targets.flatMap(h=>h.fronts.map(f=>[f.id,{f,h}])));const digest=(...b)=>createHash('sha256').update(Buffer.concat(b.map(v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength)))).digest('hex');
let checks=0,retained=[],held=[];
for(const p of q.overlays){const {f,h}=fronts.get(p.front),r=p.source,key=JSON.stringify([r.row,r.cell,r.piece,r.center]);assert.deepEqual(r,by.get(key));assert.deepEqual(h.rows[0],r);
 const [x,y,X,Y]=p.rect;assert.deepEqual(ps.bays(f),f.bays);checks++;
 if(ps.projects(f,{x:0,y:0},x,y,X-x,Y-y,.075,.004))held.push({design:p.design,front:p.front,row:r.row,cell:r.cell,piece:r.piece,rect:p.rect,reason:'actual native approach'});
 else retained.push(p);
}
q.overlays=retained;q.approachHeld=held;
const all=[...q.structural,...q.overlays],seen=new Set(),hashes={};
for(const p of all){const r=p.source,key=JSON.stringify([r.row,r.cell,r.piece,r.center]);assert.deepEqual(r,by.get(key));assert(String(r.group)==='2634'&&r.far&&!r.inside&&!r.was&&!r.hull&&!r.tilt);seen.add(key);
 const b={x:r.center[0],y:r.center[1],z:r.center[2],hx:r.half[0],hy:r.half[1],hz:r.half[2],rot:r.rot,paint:r.paint,tone:r.tone};
 const stock=joinMesh([b],undefined,[0,0,0]);assert.equal(stock.idx.length,36);hashes[key]={sha256:digest(stock.pos,stock.nrm,stock.idx,stock.paint),stockTriangles:stock.idx.length/3};
 if(p.front){assert.equal(stock.paint[2],p.stockSeed);assert.equal(p.stockSeed,p.frontSeed);}
}
const counts={},cells={};
for(const p of all){let c=counts[p.design]??={count:0,triangles:0,stockReplacedTriangles:0};c.count++;c.triangles+=p.triangles;
 const v=cells[p.source.cell]??={stockReplacedTriangles:0,candidateTriangles:0,additionalTriangles:0,authorMeshVertices:0,indexCount:0,replacementRows:0,overlayInstances:0};v.candidateTriangles+=p.triangles;v.authorMeshVertices+=p.vertices.length;v.indexCount+=p.indices.length*3;
 if(p.mode==='within-stock-envelope'){c.stockReplacedTriangles+=12;v.stockReplacedTriangles+=12;v.replacementRows++;}else{v.overlayInstances++;}
}
for(const v of Object.values(cells))v.additionalTriangles=v.candidateTriangles-v.stockReplacedTriangles;
assert.equal(Object.keys(counts).length,5);
const receipt={sourceCommit:commit,releaseSHA256:d.releaseSHA256,distinctDesigns:5,modelCounts:counts,originalGroupSourcePieces:d.original.length,sourceGroupActiveNativeRows:q.sourceGroupRows,originalClosedPrivateViews:q.sourceOpeningCount,originalPrivateViewOwners:q.sourceWindowPieces,originalPrivateViewFaces:q.sourceWindowFaces,sourceNativeHousingFronts:d.targets.reduce((s,h)=>s+h.fronts.length,0),sourceNativeHousingBays:d.targets.reduce((s,h)=>s+h.fronts.reduce((k,f)=>k+f.bays.length,0),0),validatedCurrentRowKeys:seen.size,structuralSourceRows:q.structural.length,acceptedHousingOverlays:q.overlays.length,overlaySourcePieces:new Set(q.overlays.map(p=>p.source.piece)).size,overlayFaces:new Set(q.overlays.map(p=>p.front)).size,approachChecks:checks,approachHeld:held.length,sourceCutCount:cuts.length,sourceSillCount:sills.length,stockReplacedTriangles:q.structural.length*12,candidateTriangles:all.reduce((a,p)=>a+p.triangles,0),addedTriangles:all.reduce((a,p)=>a+p.triangles,0)-q.structural.length*12,cells,sourceWorkerAndNominalMaskChecks:q.sourceChecks,initialRejections:q.initialRejections,collisionChanged:false,sourceHousingFaceGeometryChanged:false,sourceWindowOccupancyChanged:false,scope:'Exact current native rows, art-only fitted geometry within stock structural envelopes or <=80mm housing overlays. Aperture model uses current source CPU masks, not live shader derivative. Native approach gate; no renderer capacity or gameplay claim.'};
q.receipt=receipt;q.stockRowHashes=hashes;
const sourceHashes=Object.assign(d.dependencies,Object.fromEntries([...dependencies].filter(p=>!d.dependencies[p]).sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim()])));
writeFileSync(join(out,'source-receipt.json'),JSON.stringify({sourceCommit:commit,releaseSHA256:d.releaseSHA256,archiveSHA256:d.archiveSHA256,dependencies:sourceHashes},null,2)+'\n');
writeFileSync(join(out,'candidate-placements.json.gz'),gzipSync(JSON.stringify(q),{level:9}));writeFileSync(join(out,'fit-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify(receipt,null,2));
