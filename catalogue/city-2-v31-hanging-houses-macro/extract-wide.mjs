import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root,commit} from './hooks.mjs';
import {cells,mod,showsFar,nativeInfo,city,currentHashes} from './native-context.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'), {toGeometry}=await mod('src/page/draw.ts');
const [lensFile,packFolder,out,routeId]=process.argv.slice(4);
const s=JSON.parse(readFileSync(lensFile)).find(x=>x.id===routeId);
const pos=s.eye??s.eyes,at=s.target,hero=s.hero??s.feet;assert(hero);
const near=new CellStream({}, {has:id=>cells.has(id)}).wanted({x:hero.x,y:hero.y,z:hero.z},{x:0,y:0,z:0});
const cam=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.fromArray(pos);cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const rows=[];let vc=0,tc=0; 
for(const id of cells.ids){const isNear=near.has(id),stock=cells.make(id,isNear?undefined:b=>!showsFar(b)).mesh;const g=toGeometry(stock);g.computeBoundingBox();
 if(!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...stock.at)))){g.dispose();continue;}
 rows.push(stock);vc+=stock.pos.length/3;tc+=stock.idx.length/3;g.dispose();}
const palette=city.palette.map(v=>[16,8,0].map(k=>Math.min(.85,(((v>>k)&255)/255)**2*1.2)));
const tone=[[.18,.18,.16],[.24,.22,.20],[.14,.25,.15],[.35,.15,.14],[.22,.25,.19]];
const positions=new Float32Array(vc*3),colors=new Float32Array(vc*4),indices=new Uint32Array(tc*3);let v=0,i=0;
for(const m of rows){let base=v;for(let k=0;k<m.pos.length/3;k++){
 for(let j=0;j<3;j++)positions[v*3+j]=m.pos[k*3+j]+m.at[j];
 const kind=(m.nrm[k*4+3]&255)&127,rgb=kind<5?tone[kind]:(palette[m.paint?.[k*3]??0]??tone[1]);colors.set([...rgb,1],v*4);v++;}
 for(const ix of m.idx)indices[i++]=ix+base;}
for(const [name,data] of [['pos',positions],['rgba',colors],['idx',indices]])writeFileSync(join(out,'stock-'+name+'.bin'),Buffer.from(data.buffer));
const src=JSON.parse(gunzipSync(readFileSync(join(packFolder,'source-native.json.gz')))),candidate=JSON.parse(gunzipSync(readFileSync(join(packFolder,'native-candidate-scene.json.gz'))));
const ca=candidate.attrs.position.array,ct=candidate.attrs.aTint.array,rgba=new Float32Array(ca.length/3*4);for(let i=0;i<rgba.length;i+=4)rgba.set([ct[i]/127.5,ct[i+1]/127.5,ct[i+2]/127.5,1],i)
for(const [name,data] of [['pos',new Float32Array(ca)],['rgba',rgba],['idx',new Uint32Array(candidate.index)]])writeFileSync(join(out,'trial-'+name+'.bin'),Buffer.from(data.buffer));
const windows=[];const host=src.targets[0];for(const f of host.fronts)for(const w of f.nominalWindows){
 const [l,b,u,t]=w.rect,a=f.turn*Math.PI/180,fx=(l+u)/2,fy=(b+t)/2;
 windows.push({at:[f.at[0]+fx*Math.cos(a),f.at[1]+fy,f.at[2]-fx*Math.sin(a)],turn:f.turn,w:u-l,h:t-b,light:w.light,hue:w.hue});}
const key=host.rows[0].cell;assert(!near.has(key),'target should be far');
writeFileSync(join(out,'route-render-manifest.json'),JSON.stringify({source:nativeInfo,route:{...s,eyes:pos},rows:rows.length,stockVerts:vc,stockTriangles:tc,candidateVerts:ca.length/3,candidateTriangles:candidate.index.length/3,target:{stableId:host.piece,cell:key,sourceRow:host.rows[0].row},sourceHashes:currentHashes(),scope:'Source-native coarse cells and target nominal CPU aperture proxy, exact camera lens, no renderer or district dressing.'},null,2));
writeFileSync(join(out,'target-windows.json'),JSON.stringify(windows));console.log(vc,tc,ca.length/3,candidate.index.length/3)
