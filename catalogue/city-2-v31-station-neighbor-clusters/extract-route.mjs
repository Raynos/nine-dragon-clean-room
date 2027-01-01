import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root,commit,dependencies} from './hooks.mjs';
const mod = p=>import(pathToFileURL(join(root,p)));
const {Cells,joinMesh}=await mod('src/page/cells.ts');
const {showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {CityFronts,keyOf,nameOf,thrown}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {cellOf}=await mod('src/core/space.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {unpackLand}=await mod('src/zone/city/land.ts');
const {standing,thingsOf}=await mod('src/zone/city/roofs.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const readBytes=p=>{dependencies.add(p);return execFileSync('git',['-C',root,'show',commit+':'+p],{maxBuffer:32*1024*1024})};
const read=p=>JSON.parse(readBytes(p));
const cityFile=readFileSync(process.argv[3]); const releaseSHA256=createHash('sha256').update(cityFile).digest('hex');
assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const bytes=gunzipSync(cityFile),city=isPacked(bytes)?unpackCity(bytes):JSON.parse(bytes.toString());
const frontBytes=readBytes('src/zone/city/fronts/878defec.fronts'), frontArchive=new CityFronts(gunzipSync(frontBytes));
const cuts=read('src/zone/city/cuts/878defec.json').map(roomOfRow);
const prior=JSON.parse(readFileSync(process.argv[4])); const sills={sills:EVERY.flatMap(c=>(c.interiors??[]).map(s=>({card:c.id,partOf:c.partOf??null,...s})))}; console.log("current approaches",sills.sills.length);
const ps=new Passages(cuts,sills.sills);
undress(city);city.raised=read('src/zone/city/land/878defec.raised.json');const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);cutRooms(built.geo.solids,cuts);
const roofs=standing(read('src/zone/city/roofs/878defec.json'),EVERY);built.geo.solids.push(...thingsOf(roofs,city.palette));
const landBytes=readBytes('src/zone/city/land/878defec.land'); const landRaw=landBytes[0]===31?gunzipSync(landBytes):landBytes;
const cells=new Cells(built,unpackLand(landRaw.buffer.slice(landRaw.byteOffset,landRaw.byteOffset+landRaw.byteLength)));

const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'); const {toGeometry}=await mod('src/page/draw.ts');
const route=JSON.parse(readFileSync(process.argv[6])).find(x=>x.id==='zone/station-road');
assert.equal(route.mark,'station-road/road'); assert.deepEqual(route.eyes,[181.3378709417951,252.509484998911,27.214683350466416]);assert.deepEqual(route.target,[195.34237627378852,249.7260229797097,41.21918868245983]);assert.equal(route.fov,52);
const eye=route.eyes,target=route.target,lens=route.fov;
const stream=new CellStream({}, {has:id=>cells.has(id)}), near=stream.wanted(route.feet,{x:0,y:0,z:0});
const cam=new THREE.PerspectiveCamera(lens,1.6,.1,2400);cam.position.fromArray(eye);cam.lookAt(new THREE.Vector3(...target));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const closeCam=new THREE.PerspectiveCamera(26,1.6,.1,2400);closeCam.position.fromArray(eye);closeCam.lookAt(new THREE.Vector3(236,282,216));closeCam.updateMatrixWorld();
const closeFrustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(closeCam.projectionMatrix,closeCam.matrixWorldInverse));
const tone=[[.30,.30,.24],[.36,.34,.29],[.18,.30,.19],[.37,.17,.15],[.24,.28,.18]];
const palette=city.palette.map(v=>[16,8,0].map(k=>Math.min(.85,(((v>>k)&255)/255)**2*1.2)));
const rows=[];let nv=0,nt=0;
for(const id of cells.ids){
 const m=cells.make(id,near.has(id)?undefined:b=>!showsFar(b)).mesh;
 if(!m.pos.length)continue;
 const box=new THREE.Box3();box.makeEmpty();
 for(let i=0;i<m.pos.length;i+=3)box.expandByPoint(new THREE.Vector3(m.pos[i]+m.at[0],m.pos[i+1]+m.at[1],m.pos[i+2]+m.at[2]));
 if(!frustum.intersectsBox(box)&&!closeFrustum.intersectsBox(box))continue;
 nv+=m.pos.length/3;nt+=m.idx.length/3;rows.push(m);
}
const positions=new Float32Array(nv*3), colors=new Float32Array(nv*4), indices=new Uint32Array(nt*3);let v=0,i=0;
for(const m of rows){
 const base=v;
 for(let k=0;k<m.pos.length/3;k++){for(let j=0;j<3;j++)positions[v*3+j]=m.pos[k*3+j]+m.at[j];
 const kind=(m.nrm[k*4+3]&255)&127, rgb=kind<5?tone[kind]:(palette[m.paint?.[k*3]??0]??tone[1]);colors.set([...rgb,1],v*4);v++;}
 for(let j=0;j<m.idx.length;j++)indices[i++]=m.idx[j]+base;
}
const out=process.argv[5];for(const [name,buf] of [['pos',positions],['rgba',colors],['idx',indices]])writeFileSync(join(out,'stock-'+name+'.bin'),Buffer.from(buf.buffer));
writeFileSync(join(out,'wide-source-geometry.json'),JSON.stringify({source:commit,releaseSHA256,route:{...route,eye,target,fov:lens,aspect:1.6,path:'tools/media/shots/zone.js',blobHash:execFileSync('git',['-C',root,'rev-parse',commit+':tools/media/shots/zone.js'],{encoding:'utf8'}).trim()},inspection:{eye,target:[236,282,216],fov:26},sourceNativeCellCount:rows.length,stockVertices:nv,stockTriangles:nt,scope:'Native stock Cells.make based on current source camera CellStream near membership and far outside. Every wide/inspection union-frustum-intersecting cell, source palette and actual source terrain. No dynamic district dressing, shaders or gameplay.'},null,2)+'\n');
console.log('exact Station Road geometry',rows.length,nv,nt);
