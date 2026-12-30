import * as THREE from 'three/webgpu';
import { uniform, vec4 } from 'three/tsl';
import { oppositeBank } from './source/src/look/light/harbour.ts';
import { oppositeBankRoofFilter } from './source/src/look/light/harbour-roof-filter.ts';
import { hourAt, toSun } from './source/src/look/light/hours.ts';
import { HOURS as sourceHours } from './source/pages/city/hours.ts';

const state=window.preview={stage:'boot',errors:[],frames:[],source:'Actual original oppositeBank + separate optional roof derivative filter'};
const asrt=(condition,message)=>{if(!condition)throw Error(message)};
window.addEventListener('unhandledrejection', e=>state.errors.push(String(e.reason?.stack??e.reason)));
window.addEventListener('error', e=>state.errors.push(String(e.error?.stack??e.message)));
const cfg=await fetch('./config.json').then(r=>r.json());
const reference=await fetch('./stock-source.json.gz').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()).then(x=>x[0]);
const width=960,height=600;
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setSize(width,height);renderer.setPixelRatio(1);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.65;document.body.append(renderer.domElement);
const sun=uniform(new THREE.Vector3(0,1,0)),under=uniform(new THREE.Color()),lamps=uniform(0),tide=uniform(0),bolt=vec4(0),strength=uniform(0),diagnostic=uniform(0);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,width/height,.1,9000);
const stockBG=new THREE.Color();
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
const attrBytes=a=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
let stock,art,current='above';
const nightSky={under:[.077,.086,.145],skyline:[.125,.123,.212],far:.81};
const warm={under:[1.34,1.39,1.59],skyline:[2.48,2.43,2.38],far:.025};
function day(clock){
 // Exact dry interpolation used in original HarbourLight.follow + hourAt.
 if(clock===20.5){
   sun.value.set(0,0,0);under.value.setRGB(...nightSky.under);lamps.value=nightSky.far;stockBG.setRGB(...nightSky.skyline);
   state.light={clock,rain:0,tide:0,sun:sun.value.toArray(),under:under.value.toArray(),lamps:lamps.value,constantBackgroundSkyline:stockBG.toArray(),exposure:.65,curve:'ACES fixed dry night control; no full game film or foreground'};return;
 }
 asrt(clock>=9.5&&clock<=16.2,'daytime or isolated night control only');
 const a=sourceHours.noon,b=clock<=12.5?sourceHours.noon:warm;
 const t=clock<=12.5?0:THREE.MathUtils.smoothstep(clock,12.5,16.2);
 const blend=(x,y)=>x.map((v,i)=>v*(1-t)+y[i]*t);
 sun.value.fromArray(toSun(hourAt(clock)));under.value.setRGB(...blend(a.under,b.under));lamps.value=a.far*(1-t)+b.far*t;
 stockBG.setRGB(...blend(a.skyline,b.skyline));state.light={clock,rain:0,tide:0,sun:sun.value.toArray(),under:under.value.toArray(),lamps:lamps.value,constantBackgroundSkyline:stockBG.toArray(),exposure:.65,curve:'ACES fixed control, no full game film, atmosphere or foreground'};
}
function lens(id,offset=0,night=false){
 const c=cfg.cameras.find(x=>x.id===id);asrt(c,'unknown source lens');current=id;
 camera.position.fromArray(c.eye);camera.fov=c.fov;camera.lookAt(new THREE.Vector3(...c.target));
 // Lateral camera translation in source camera's actual right vector;
 // exact original orientation and FOV, not a re-aimed camera.
 const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
 camera.position.addScaledVector(right,offset);
 camera.updateProjectionMatrix();camera.updateMatrixWorld();day(night?20.5:c.hour);
 state.lens=id;state.camera={source:c,actualPosition:camera.position.toArray(),quat:camera.quaternion.toArray(),fov:camera.fov,lateralM:offset,right:right.toArray(),night};
}
async function geometryGuard(){
 const a=stock.geometry,b=art.geometry,k=['position','normal','iHarbour','iPlot','iTurn','iEast','iWest'];
 asrt(a.instanceCount===7104&&b.instanceCount===a.instanceCount&&a.index.count===24&&b.index.count===24,'native instance/tri count');
 const rowAttrs={iHarbour:reference.rows.flatMap(r=>[...r.center,r.seed]),iPlot:reference.rows.flatMap(r=>[...r.size,r.pier]),iTurn:reference.rows.flatMap(r=>[...r.turn,r.velocity,r.part]),iEast:reference.rows.flatMap(r=>r.east),iWest:reference.rows.flatMap(r=>r.west),position:reference.basePositions,normal:reference.baseNormals,index:reference.indices};
 const h=[];
 for(const name of [...k,'index']){
  const x=name==='index'?a.index:a.getAttribute(name),y=name==='index'?b.index:b.getAttribute(name);
  asrt(x.array.constructor===y.array.constructor&&x.itemSize===y.itemSize&&x.normalized===y.normalized,name+' metadata');
  asrt(eq(attrBytes(x),attrBytes(y)),name+' source candidate differs');
  asrt(eq([...x.array],rowAttrs[name]),name+' H16 source register mismatch');
  h.push({name,sha256:await digest(attrBytes(x)),bytes:attrBytes(x).length,count:x.count,type:x.array.constructor.name,itemSize:x.itemSize,normalized:x.normalized,exactStockCandidate:true,exactSourceRegister:true});
 }
 asrt(a.getAttribute('iMacro')===undefined,'original stock mutated');
 const mask=b.getAttribute('iMacro').array,ids=[];for(let i=0;i<mask.length;i++){asrt(Number.isInteger(mask[i])&&mask[i]>=0&&mask[i]<=20,'bad selector');if(mask[i]){ids.push(i);asrt(cfg.selectedIndices[mask[i]-1]===i,'ordinal identity mismatch')}}
 asrt(eq(ids,cfg.selectedIndices),'wrong source target list');
 const stockTerrain={material:stock.material.constructor.name,depthWrite:stock.material.depthWrite,depthTest:stock.material.depthTest,renderOrder:stock.renderOrder,frustumCulled:stock.frustumCulled};
 const candTerrain={material:art.material.constructor.name,depthWrite:art.material.depthWrite,depthTest:art.material.depthTest,renderOrder:art.renderOrder,frustumCulled:art.frustumCulled};
 asrt(JSON.stringify(stockTerrain)===JSON.stringify(candTerrain),'draw/cull contract mutated');
 return {attributes:h,stockInstances:a.instanceCount,candidateInstances:b.instanceCount,stockIndicesPerInstance:a.index.count,candidateIndicesPerInstance:b.index.count,triangles:a.instanceCount*a.index.count/3,selectorIndices:ids,selectorBytes:mask.byteLength,selectorSHA256:await digest(attrBytes(b.getAttribute('iMacro'))),nativeDrawContract:stockTerrain};
}
const begin=performance.now();
try{
 state.stage='init';await renderer.init();state.backend=renderer.backend.isWebGPUBackend?'WebGPU':'other';asrt(state.backend==='WebGPU','Actual WebGPU required');
 state.stage='build real stock';stock=oppositeBank(sun,under,lamps,false,renderer.reversedDepthBuffer,tide,bolt);
 state.stage='build exact roof-filter twin';art=oppositeBankRoofFilter(sun,under,lamps,false,renderer.reversedDepthBuffer,tide,bolt,cfg.selectedIndices,strength,diagnostic); 
 state.stage='verify full native geometry';state.geometry=await geometryGuard();scene.add(stock,art);lens('above');
 const device=renderer.backend.device,queue=device.queue;
 const gpu=async()=>{
   const rows=[];for(const name of ['position','normal','iHarbour','iPlot','iTurn','iEast','iWest','index']){
     const x=name==='index'?stock.geometry.index:stock.geometry.getAttribute(name),y=name==='index'?art.geometry.index:art.geometry.getAttribute(name);
     const xb=renderer.backend.get(x)?.buffer,yb=renderer.backend.get(y)?.buffer;
     if(!xb||!yb||!(xb.usage&GPUBufferUsage.COPY_SRC)||!(yb.usage&GPUBufferUsage.COPY_SRC)||xb.size%4||yb.size%4){
       rows.push({name,available:false,reason:'backend geometry buffer readback unavailable'});continue;
     }
     const get=async source=>{const dest=device.createBuffer({size:source.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});const enc=device.createCommandEncoder();enc.copyBufferToBuffer(source,0,dest,0,source.size);queue.submit([enc.finish()]);await dest.mapAsync(GPUMapMode.READ);const bytes=new Uint8Array(dest.getMappedRange()).slice();dest.unmap();dest.destroy();return bytes;};
     const a=await get(xb),b=await get(yb);asrt(eq(a,b),name+' GPU geometry differs');rows.push({name,available:true,bytes:a.length,sha256:await digest(a),exact:true});
   }return rows;
 };
 window.previewFrame=async(mode,id='above',offset=0,night=false)=>{
   lens(id,offset,night);stock.visible=mode==='stock';art.visible=!stock.visible;strength.value=mode==='candidate'?1:0;diagnostic.value=mode==='mask'?1:0;
   scene.background=mode==='mask'?new THREE.Color(0):stockBG;
   // Diagnostic: ordinal/255 in red and binary roof mask in green; bypass
   // ACES/gamma only for raw ID image, normal stock/candidate use same grade.
   renderer.toneMapping=mode==='mask'?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;
   renderer.outputColorSpace=mode==='mask'?THREE.LinearSRGBColorSpace:THREE.SRGBColorSpace;
   renderer.render(scene,camera);await queue.onSubmittedWorkDone();
   const f={mode,id,offset,night,triangleCount:renderer.info.render.triangles,drawCalls:renderer.info.render.drawCalls,elapsed:performance.now()-begin,camera:state.camera,light:state.light};state.frames.push(f);return f;
 };
 state.stage='render original stock';await window.previewFrame('stock','above');
 state.stage='compile exact roof filter variant with strength 0';await window.previewFrame('noop','above');
 state.stage='GPU immutable attribute parity';state.gpuGeometry=await gpu();
 await window.previewFrame('stock','above');state.stage='ready stock';
}catch(e){state.stage='failed';state.failure=String(e.stack??e);console.error(e)}
