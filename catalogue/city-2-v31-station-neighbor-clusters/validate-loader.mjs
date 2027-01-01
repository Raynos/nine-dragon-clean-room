import assert from 'node:assert/strict';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const three=resolve(process.env.CITY2_THREE_DIR);
const {GLTFLoader}=await import(pathToFileURL(join(three,'examples/jsm/loaders/GLTFLoader.js')));
const dir=resolve(process.argv[2]);const expected=JSON.parse(readFileSync(join(dir,'glb-receipt.json')));
const out=[];
for(const e of expected){
 const buf=readFileSync(join(dir,'models',e.path)), g=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
 let tris=0, meshes=0;g.scene.traverse(o=>{if(!o.isMesh)return;meshes++;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
 assert.equal(tris,e.triangles);out.push({file:e.path,triangles:tris,meshes});
}
writeFileSync(join(dir,'loader-receipt.json'),JSON.stringify({loader:'Three GLTFLoader native import (no renderer)',count:out.length,models:out},null,2)+'\n');console.log(out);
