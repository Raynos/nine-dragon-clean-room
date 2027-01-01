/** Far material-field budget alternative. Does not modify source draw/physics or count as extra designs.
 * Uses exact previously verified rectangle list, native Shape, one flat quad per opaque panel.
 */
import {root,commit} from './hooks.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const out=process.argv[3],{Shape}=await import(pathToFileURL(join(root,'src/look/parts/shape.ts')));
const f=JSON.parse(gunzipSync(readFileSync(join(out,'placements.json.gz'))));assert.equal(f.receipt.source,commit);
const s=new Shape(), M={'01-plinth':[.58,.41,.25],'02-buttress':[.105,.20,.22],'03-transfer':[.32,.13,.075],'04-lattice':[.53,.49,.40],'05-cap':[.135,.265,.21]};
const colorHist={};
for(const p of f.accepted){assert(p.rect[1]>3.15);const depth=.009; assert(depth<p.depth);s.at(p.at,p.turn,()=>{
  const a=[[0,0,depth],[p.w,0,depth],[p.w,p.h,depth],[0,p.h,depth]].map(([x,y,z])=>s.point([x,y,z],[0,0,1],x,y,{scan:'plain',tint:M[p.id],grime:.54,wet:.20}));
  s.tri(a[0],a[1],a[2]);s.tri(a[0],a[2],a[3]);
 });colorHist[p.id]=(colorHist[p.id]??0)+1;}
const g=s.build(),raw={index:Array.from(g.index.array),attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,{stride:v.itemSize,array:Array.from(v.array)}]))};
const vc=g.attributes.position.count,ic=g.index.count;assert.equal(vc,4*f.accepted.length);assert.equal(ic,6*f.accepted.length);
const byShapeBytes=Object.values(g.attributes).reduce((n,v)=>n+v.array.byteLength,g.index.array.byteLength);
writeFileSync(join(out,'planar-native-shape.json.gz'),gzipSync(JSON.stringify(raw),{level:9}));
writeFileSync(join(out,'planar-receipt.json'),JSON.stringify({source:commit,scope:'Alternative only: five existing macro designs, 272 accepted rectangles, planar material proxy; exact footprint maintained. Native Shape unpadded bytes, not reserved Whole capacity.',colors:colorHist,vertices:vc,triangles:ic/3,nativeShapeBytes:byShapeBytes,stockCellPackedBytesHypothetical:20*vc+4*ic,fullStructuralTriangles:f.receipt.triangles,fullStructuralPackedBytesHypothetical:20*f.receipt.vertices+12*f.receipt.triangles,triangleReduction:1-ic/3/f.receipt.triangles},null,2)+'\n');
console.log(vc,ic/3,byShapeBytes);
