import {root,commit} from './hooks.mjs';import {mountAssembly} from './mount.mjs';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {pathToFileURL} from 'node:url';import {join} from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const out=process.argv[3],unpack=p=>JSON.parse(gunzipSync(readFileSync(join(out,p)))),src=unpack('source-native.json.gz'),d=unpack('placements.json.gz'),whole=unpack('native-candidate-scene.json.gz');
assert.equal(src.source,commit);const {Shape}=await import(pathToFileURL(join(root,'src/look/parts/shape.ts')));
const lookup=new Map(src.targets.flatMap(h=>h.fronts.map(f=>[f.id,{h,f}]))),shapes=new Map();let mounts=0,rejects=0;
for(const p of d.accepted){
 const {h,f}=lookup.get(p.front),r=h.rows[0],m={piece:h.piece,activeIndex:h.activeIndex,group:h.group,row:r.row,cell:r.cell,sourceSeed:f.seed,seed:f.seed,front:f.id,faceAt:f.at,faceWidth:f.wide,faceHeight:f.high,turn:f.turn,far:r.far,phone:r.phone,center:r.center,half:r.half};
 const s=shapes.get(p.cell)??new Shape();assert(mountAssembly(s,p,m));mounts++;shapes.set(p.cell,s);
 for(const bad of [{...m,seed:(m.seed+1)%256},{...m,activeIndex:m.activeIndex+1},{...m,center:[m.center[0]+.001,...m.center.slice(1)]},{...m,far:false},{...m,cell:'0,0,0'},{...m,turn:NaN},{...m,faceWidth:NaN},{...m,group:'0'},{...m,row:m.row+1},{...m,piece:'foreign'},{...m,phone:false},{...m,half:[m.half[0]+.01,...m.half.slice(1)]}]){assert.equal(mountAssembly(s,p,bad),false);rejects++;}
 for(const badP of [{...p,depth:.27},{...p,rect:[p.rect[0],2.5,p.rect[2],2.5+p.h],at:[p.at[0],p.faceAt[1]+2.5,p.at[2]]}]){assert.equal(mountAssembly(s,badP,m),false);rejects++;}
}
let worldPos=0,worldIndex=0,maxWorldDeviation=0;
for(const p of d.accepted){
 const pos=whole.attrs.position.array,n=whole.attrs.normal.array;const start=worldPos,stop=start+p.vertices;
 const i0=worldIndex,end=i0+p.triangles*3;
 for(let i=start;i<stop;i++){
  const [x,y,z]=pos.slice(i*3,i*3+3).map((v,j)=>v-p.at[j]), a=p.turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a),q=[c*x-s*z,y,s*x+c*z];
  assert(q.every(Number.isFinite));for(let k=0;k<3;k++)maxWorldDeviation=Math.max(maxWorldDeviation,-q[k],q[k]-[p.w,p.h,p.depth][k]);
 }
 for(let i=i0;i<end;i++)assert(whole.index[i]>=start&&whole.index[i]<stop);
 worldPos=stop;worldIndex=end;
}
assert.equal(worldPos,whole.attrs.position.array.length/3);assert.equal(worldIndex,whole.index.length);assert(maxWorldDeviation<.00005,maxWorldDeviation);
const receipts=[];
for(const [cell,s] of shapes){const g=s.build(),a=g.attributes.position.array,ix=g.index.array,bytes=Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,v.array.byteLength]));
 assert.equal(g.attributes.position.count,d.receipt.perCell[cell].vertices);assert.equal(ix.length/3,d.receipt.perCell[cell].triangles);
 const n=Object.values(bytes).reduce((n,v)=>n+v,ix.byteLength);g.computeBoundingBox();
 receipts.push({cell,vertices:g.attributes.position.count,indexCount:ix.length,triangles:ix.length/3,attributeBytes:bytes,indexBytes:ix.byteLength,totalUnpaddedNativeShapeBytes:n,bounds:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()],nativeHash:createHash('sha256').update(Buffer.from(a.buffer)).update(Buffer.from(ix.buffer)).digest('hex')});
}
writeFileSync(join(out,'mounted-receipt.json'),JSON.stringify({mounts,rejects,worldPos,triangles:worldIndex/3,maxWorldDeviation,cellBatches:receipts,scope:'Headless actual Shape assemblies per cell; exact authored geometry/attributes only, no runtime GPU reservation or state change'},null,2)+'\n');
console.log('mounts',mounts,'fail-closed variations',rejects,'world vertices',worldPos,'world triangle count',worldIndex/3,'max rounding deviation',maxWorldDeviation);
