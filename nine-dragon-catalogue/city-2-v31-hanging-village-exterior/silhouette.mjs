// Four representative houses; projection of visible-face union is computed separately in Python.
// Compare candidate assembly to the native house recipe in the exact representative local frame.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
import {makeHangingModels} from './hanging-models.mjs';
const from=p=>import(pathToFileURL(join(root,p)));
const {Shape}=await from('src/look/parts/shape.ts');
const {house,luck}=await from('src/districts/hanging-village/houses.ts');
const model=makeHangingModels({Shape,luck});
const e=JSON.parse(readFileSync(process.argv[3]));
const sample=['v63','v59','v33','b0h0'];
const output=[];
for(const orig of e.hs.filter(h=>sample.includes(h.id))){
 const h={...orig,x:0,y:0,z:0,turn:0};
 const original=new Shape(),mid=new Shape(),far=new Shape();
 const drawnNear=orig.id.startsWith('v')?orig.row===0:orig.row<3;
 house(original,h,drawnNear);model.draw(mid,h);model.draw(far,h,true);
 const get=shape=>{const g=shape.build();return {pos:Array.from(g.attributes.position.array),index:Array.from(g.index.array)}};
 output.push({house:h,originalNativeNearFlag:drawnNear,original:get(original),mid:get(mid),far:get(far)});
}
writeFileSync(process.argv[4],JSON.stringify(output));
