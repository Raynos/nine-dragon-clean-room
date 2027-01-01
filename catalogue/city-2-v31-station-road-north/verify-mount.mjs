import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {canMount,worldGeometry,pin} from './mount.mjs';
const dir=process.argv[2],d=JSON.parse(gunzipSync(readFileSync(join(dir,'source-native.json.gz')))),q=JSON.parse(gunzipSync(readFileSync(join(dir,'candidate-placements.json.gz'))));
assert.equal(d.source,pin);
const key=r=>JSON.stringify([r.row,r.cell,r.piece,r.center]),rows=new Map(d.rows.map(r=>[key(r),r]));
const records=[...q.structural,...q.overlays];let verts=0,tri=0,denied=0,maxOver=0;const cells={};
for(const p of records){
 const r=rows.get(key(p.source));assert(r);
 const state={sourceCommit:pin,stockRowPresent:true,rowCovered:false,liveFar:true,nearResident:false,demolitionPending:false,front:p.front,stockSeed:p.stockSeed,frontSeed:p.frontSeed,faceAt:p.faceAt,turn:p.turn,clearSourceApertures:true,clearNominalPaint:true,clearApproach:true};
 assert(canMount(p,r,state));const a=worldGeometry(p,r,state);assert(a);
 for(const bad of [{sourceCommit:'old'},{stockRowPresent:false},{rowCovered:true},{liveFar:false},{nearResident:true},{demolitionPending:true},...(p.front?[{stockSeed:p.stockSeed+1},{clearSourceApertures:false},{clearNominalPaint:false},{clearApproach:false},{faceAt:[0,0,0]}]:[])]){assert(!canMount(p,r,{...state,...bad}));denied++}
 for(const bad of [{piece:'stale'},{pieceIndex:r.pieceIndex+1},{row:r.row+1},{cell:'bad'},{center:r.center.map(a=>a+1)},{half:r.half.map(a=>a+.02)},{was:{}}]){assert(!canMount(p,{...r,...bad},state));denied++}
 verts+=a.pos.length;tri+=a.index.length/3;
 assert(a.pos.flat().every(Number.isFinite));assert(a.index.every(i=>i>=0&&i<a.pos.length));
 const A=2*Math.atan2(r.rot.y,r.rot.w),c=Math.cos(A),s=Math.sin(A);
 for(const w of a.pos){if(p.front)continue;const [dx,dy,dz]=w.map((x,i)=>x-r.center[i]);const v=[dx*c-dz*s,dy,dx*s+dz*c];for(let k=0;k<3;k++)maxOver=Math.max(maxOver,Math.abs(v[k])-r.half[k]);}
 const v=cells[r.cell]??={records:0,indexCount:0,authorVertices:0};v.records++;v.indexCount+=a.index.length;v.authorVertices+=a.pos.length;
}
assert(maxOver<2e-6);assert.equal(records.length,165);assert.equal(tri,q.receipt.candidateTriangles);
const receipt={sourcePin:pin,exactNativeSourceRecordsMountedInHeadlessWorldTransform:records.length,verifiedIndexedWorldVertices:verts,verifiedIndexedTriangles:tri,maxWorldEnvelopeOverrunM:maxOver,rejectedAdversarialStaleIdentityOrLifecycleTests:denied,cells,scope:'Generic world-space art mesh transform and strict source/lifecycle gate only; no GPU, no native Whole buffer reservation or live integration claim.'};
writeFileSync(join(dir,'mount-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt,null,2));
