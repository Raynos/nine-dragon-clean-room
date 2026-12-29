// Run after applying the candidate patch, then reverse it in the pinned checkout.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const {float}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.tsl.js')));
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
globalThis.window={location:{search:''}};
const {cityWalls}=await import(pathToFileURL(join(root,'pages/city/look.ts')));
const contains=(node,text)=>{let found=false;node.traverse(n=>{if(n.value===text)found=true;});return found;};
for(const search of ['', '?ballroomFar=invalid', '?ballroomFar=courses']){
 window.location.search=search;
 const m=cityWalls([0x777777,0x413112],float(1));
 assert.ok(m.colorNode && m.emissiveNode);
 assert.equal(contains(m.colorNode,123.769),search.endsWith('=courses'));
 assert.equal(contains(m.emissiveNode,123.769),false);
 console.log(search||'(default)','colour branch',contains(m.colorNode,123.769),'emissive branch',false);
}
