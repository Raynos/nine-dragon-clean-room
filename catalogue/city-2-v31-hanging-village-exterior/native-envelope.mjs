import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
import {makeHangingModels} from './hanging-models.mjs';
const from=p=>import(pathToFileURL(join(root,p)));
const {Shape}=await from('src/look/parts/shape.ts');
const {house,luck}=await from('src/districts/hanging-village/houses.ts');
const model=makeHangingModels({Shape,luck});
const e=JSON.parse(readFileSync(process.argv[3])); const reports=[];
const measure=s=>{const g=s.build();g.computeBoundingBox();return {bounds:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()],triangles:g.index.count/3}};
for(const orig of e.hs){
 const h={...orig,x:0,y:0,z:0,turn:0}, near=orig.id.startsWith('v')?orig.row===0:orig.row<3,on=new Shape(),m=new Shape(),f=new Shape();
 house(on,h,near);model.draw(m,h);model.draw(f,h,true);
 const native=measure(on),mid=measure(m),far=measure(f);
 for(const x of [mid,far]) x.overhangM=Math.max(0,...native.bounds[0].map((c,i)=>c-x.bounds[0][i]),...native.bounds[1].map((c,i)=>x.bounds[1][i]-c));
 assert(mid.overhangM<.001&&far.overhangM<.001,h.id+' '+JSON.stringify({native,mid,far}));
 reports.push({id:h.id,sourceNearFlag:near,native,mid,far});
}
const counts={addressCount:reports.length,totalActualCurrentNativeStaticHouseTriangles:reports.reduce((n,x)=>n+x.native.triangles,0),middleMaximumOverhangM:Math.max(...reports.map(x=>x.mid.overhangM)),farMaximumOverhangM:Math.max(...reports.map(x=>x.far.overhangM))};
writeFileSync(process.argv[4],JSON.stringify({note:'Actual current house() call detail flags from shapes.ts; view-independent static local bounds and triangles only. Not whole district or actual live runtime performance.',counts,reports},null,2)+'\n');
console.log(counts);
