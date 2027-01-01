import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const {GLTFLoader}=await import(pathToFileURL(join(resolve(process.env.CITY2_THREE_DIR),'examples/jsm/loaders/GLTFLoader.js')))
const dir=resolve(process.argv[2]);const rep=JSON.parse(readFileSync(join(dir,'representatives.json')));const out=[]
for(const e of rep){
 const buf=readFileSync(join(dir,e.file));assert.equal(createHash('sha256').update(buf).digest('hex'),e.sha256)
 const g=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
 let tris=0,meshes=0
 g.scene.traverse(o=>{if(!o.isMesh)return;meshes++;const p=o.geometry.attributes.position.array,i=o.geometry.index.array;assert.ok(p.every(Number.isFinite));assert.ok(i.every(k=>k>=0&&k<p.length/3));let n=o.geometry.attributes.normal.array;for(let j=0;j<n.length;j+=3)assert(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1)<1e-4);for(let k=0;k<i.length;k+=3){const a=i[k]*3,b=i[k+1]*3,c=i[k+2]*3;const u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]];const f=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const m=Math.hypot(...f);assert(m>1e-8);for(const j of [a,b,c])assert((f[0]*n[j]+f[1]*n[j+1]+f[2]*n[j+2])/m>.999);};tris+=i.length/3})
 assert.equal(tris,e.candidateTriangles);out.push({file:e.file,triangles:tris,meshes,sha256:e.sha256})
}
assert.equal(new Set(out.map(x=>x.sha256)).size,rep.length)
writeFileSync(join(dir,'loader-receipt.json'),JSON.stringify({loader:'Three 0.187 native GLTFLoader import (headless)',models:out,validGLBs:out.length},null,2)+'\n')
console.log(out.length,'GLBs validated')
