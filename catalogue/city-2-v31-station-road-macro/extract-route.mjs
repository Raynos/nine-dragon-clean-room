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
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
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

const route=JSON.parse(readFileSync(process.argv[5])).find(x=>x.id==='zone/station-road'), out=process.argv[6], src=JSON.parse(gunzipSync(readFileSync(process.argv[7]))), cand=JSON.parse(gunzipSync(readFileSync(process.argv[8])));
const stream=new CellStream({}, {has:id=>cells.has(id)}), near=stream.wanted(route.feet,{x:0,y:0,z:0});
const cam=new THREE.PerspectiveCamera(route.fov,1.6,.1,2400);cam.position.fromArray(route.eyes);cam.lookAt(new THREE.Vector3(...route.target));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const rows=[];let vc=0,tc=0;
for(const id of cells.ids){
 const m=cells.make(id,near.has(id)?undefined:b=>!showsFar(b)).mesh,g=toGeometry(m);
 g.computeBoundingBox();
 if(frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...m.at)))){rows.push(m);vc+=m.pos.length/3;tc+=m.idx.length/3;}
 g.dispose();
}
const palette=city.palette.map(v=>[16,8,0].map(k=>Math.min(.85,(((v>>k)&255)/255)**2*1.2)));
const tone=[[.18,.18,.16],[.24,.22,.20],[.14,.25,.15],[.35,.15,.14],[.22,.25,.19]];
const positions=new Float32Array(vc*3), colors=new Float32Array(vc*4), indices=new Uint32Array(tc*3);let v=0,i=0;
for(const m of rows){const base=v;
 for(let k=0;k<m.pos.length/3;k++){for(let j=0;j<3;j++)positions[v*3+j]=m.pos[k*3+j]+m.at[j];const kind=(m.nrm[k*4+3]&255)&127,rgb=kind<5?tone[kind]:(palette[m.paint?.[k*3]??0]??tone[1]);colors.set([...rgb,1],v*4);v++;}
 for(let j=0;j<m.idx.length;j++)indices[i++]=m.idx[j]+base;
}
const emit=(prefix,data)=>{for(const [name,a] of Object.entries(data))writeFileSync(join(out,prefix+'-'+name+'.bin'),Buffer.from(a.buffer));};
emit('route-stock',{pos:positions,rgba:colors,idx:indices});
const ca=cand.attrs.aTint.array; const cv=cand.attrs.position.array.length/3,cc=new Float32Array(cv*4);
for(let k=0;k<cv;k++)cc.set([ca[k*4]/127.5,ca[k*4+1]/127.5,ca[k*4+2]/127.5,1],k*4);
emit('route-trial',{pos:new Float32Array(cand.attrs.position.array),rgba:cc,idx:new Uint32Array(cand.index)});
const t=src.targets[0],f=t.fronts, pp=cand.attrs.position.array;let xs=[],ys=[];
for(let k=0;k<pp.length;k+=3){let p=new THREE.Vector3(pp[k],pp[k+1],pp[k+2]).project(cam);xs.push((p.x*.5+.5)*1280);ys.push((.5-p.y*.5)*800);}
const bounds=[Math.max(0,Math.floor(Math.min(...xs)-12)),Math.max(0,Math.floor(Math.min(...ys)-12)),Math.min(1280,Math.ceil(Math.max(...xs)+12)),Math.min(800,Math.ceil(Math.max(...ys)+12))];
const nativeSeed=t.rows[0].nominalPaint[2];
writeFileSync(join(out,'route-render-manifest.json'),JSON.stringify({source:commit,releaseSHA256,route,rows:rows.length,stockVerts:vc,stockTriangles:tc,candidateVerts:cv,candidateTriangles:cand.index.length/3,bounds,sourceNear:near.has(t.rows[0].cell),nativeSeed,scope:'Frustum stock mesh extracted via native Cells/CellStream; exact candidate Shape overlay. Offline color palette proxy only, not game renderer. No runtime cover filtering; silhouettes of source native static cells only.'},null,2));console.log(vc,tc,cv,cand.index.length/3,bounds);
