/** Re-use strict same mounts as a very-far planar material-relief candidate.
 * No new design count, no colliders. All quads at original depth; no side silhouettes. */
import {root} from './hooks.mjs';import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const dir=process.argv[3],p=JSON.parse(gunzipSync(readFileSync(join(dir,'placements.json.gz'))));
const {Shape}=await import(pathToFileURL(join(root,'src/look/parts/shape.ts')));
const shape=new Shape();let n=0;
for(const rec of p.fits){assert(rec.strictNominalPaintClear);
 shape.at(rec.at,rec.turn,()=>{for(const q of rec.parts){
  const [a,b]=q.lo,[c,d,e]=q.hi;
  shape.quad([a,b,e],[c,b,e],[c,d,e],[a,d,e],{scan:'plain',tint:q.rgb,wet:.33,grime:.59});n++;
 }});
}
const g=shape.build(),pos=g.attributes.position.array,idx=g.index.array;assert.equal(idx.length/3,n*2);assert.equal(pos.length/3,n*4);assert.equal(n,p.summary.partCount);assert(pos.every(Number.isFinite));assert(idx.every(v=>v<pos.length/3));
const stats={source:p.summary.source,modules:p.fits.length,planes:n,vertices:pos.length/3,triangles:idx.length/3,versusFullShapeTriangles:p.summary.farTriangles,sourceAperturesUnchanged:true,collisionChanged:false,materialFormat:'Shape native attributes',attributeBytes:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,a.array.byteLength])),indexBytes:idx.byteLength,totalRawShapeBufferBytes:Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,idx.byteLength),note:'Alternate planar relief only (not distinct designs). Full sides lost; inspect at oblique angles. No actual far integration or generation of new apartments.'};
writeFileSync(join(dir,'far-planes.json.gz'),gzipSync(JSON.stringify({source:p.summary.source,rows:[{cell:'0,4,5',position:Array.from(pos),index:Array.from(idx),tint:Array.from(g.attributes.aTint.array)}]}),{level:9}));
writeFileSync(join(dir,'far-planes-receipt.json'),JSON.stringify(stats,null,2)+'\n');console.log(stats)
