import {readFileSync,writeFileSync} from 'node:fs';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {root} from '../publish/hooks.mjs';import {cells,mod,showsFar,nativeInfo,city} from '../publish/native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'), {toGeometry}=await mod('src/page/draw.ts');
const {TowerFarRestore}=await import(pathToFileURL(join(root,'src/zone/city/tower-far.ts')).href);
const {EVERY,spread,inside}=await mod('src/zone/city/district.ts'), {skylineCard}=await mod('src/zone/city/skyline.ts');
const stream=new CellStream({}, {has:id=>cells.has(id)}), tower=new TowerFarRestore(cells,false);
const s=JSON.parse(readFileSync(process.argv[4])).find(x=>x.id===process.argv[6]), out=process.argv[5];
const pos=s.eyes,at=s.target,hero=[s.feet.x,s.feet.y,s.feet.z], near=stream.wanted({x:hero[0],y:hero[1],z:hero[2]},{x:0,y:0,z:0});
const cam=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.fromArray(pos);cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const distance=(p,b)=>Math.hypot(...['x','y','z'].map((k,i)=>Math.max(b.min[k]-p[i],p[i]-b.max[k],0)));
const covered=s=>skylineCard.covers.some(b=>inside(spread(s),b))||EVERY.filter(c=>c.id!=='skyline'&&c.covers&&c.open&&!c.story&&distance(hero,c.box)<=130).some(c=>c.covers.some(b=>inside(spread(s),b)));
const rows=[];let vc=0,tc=0,addV=0,addT=0; 
for(const id of cells.ids){const isNear=near.has(id),stock=cells.make(id,isNear?undefined:b=>!showsFar(b)).mesh,trial=isNear?stock:tower.append(id,stock,b=>!covered(b));const g=toGeometry(trial);g.computeBoundingBox();
 if(!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...trial.at))))continue;
 const p=trial.pos.length/3, v=stock.pos.length/3, i=stock.idx.length;
 rows.push({stock,trial,p,v,i});vc+=v;tc+=i/3;addV+=p-v;addT+=(trial.idx.length-i)/3;g.dispose();}
const palette=city.palette.map(v=>[16,8,0].map(k=>Math.min(.85,(((v>>k)&255)/255)**2*1.2)));
const tone=[[.18,.18,.16],[.24,.22,.20],[.14,.25,.15],[.35,.15,.14],[.22,.25,.19]];
const fill=(prefix,nv,nt,candidate)=>{
 const positions=new Float32Array(nv*3), colors=new Float32Array(nv*4), indices=new Uint32Array(nt*3);let v=0,i=0;
 for(const r of rows){const m=candidate?r.trial:r.stock, lo=candidate?r.v:0, hi=candidate?r.p:r.v;
  for(let k=lo;k<hi;k++){for(let j=0;j<3;j++)positions[v*3+j]=m.pos[k*3+j]+m.at[j];
   const kind=(m.nrm[k*4+3]&255)&127, rgb=kind<5?tone[kind]:(palette[m.paint?.[k*3]??0]??tone[1]);colors.set([...rgb,1],v*4);v++;}
  const loI=candidate?r.i:0,hiI=candidate?m.idx.length:r.i, base=v-(hi-lo)-lo;
  for(let j=loI;j<hiI;j++)indices[i++]=m.idx[j]+base;
 }
 for(const [name,data] of [['pos',positions],['rgba',colors],['idx',indices]])writeFileSync(join(out,prefix+'-'+name+'.bin'),Buffer.from(data.buffer));
}
fill('route-stock',vc,tc,false);fill('route-trial',addV,addT,true);
writeFileSync(join(out,'route-render-manifest.json'),JSON.stringify({source:nativeInfo,route:s,rows:rows.length,stockVerts:vc,stockTriangles:tc,candidateVerts:addV,candidateTriangles:addT},null,2));console.log(vc,tc,addV,addT);
