import * as THREE from 'three/webgpu';
import { uniform, vec4, vec3, float, pass, mix, clamp, exp, dot, pow, max, smoothstep, cameraPosition,normalize } from 'three/tsl';
import { oppositeBank, harbour } from './source/src/look/light/harbour.ts';
import { dome } from './source/pages/city/dome.ts';
import { mountains } from './source/src/look/light/kowloon/mountains.ts';
import { darkGrade } from './dark-grade-exact.ts';
import { oppositeBankCombined } from './source/src/look/light/harbour-combined.ts';
import { hourAt, toSun } from './source/src/look/light/hours.ts';
import { HOURS as sourceHours } from './source/pages/city/hours.ts';

const state=window.preview={stage:'boot',errors:[],frames:[],source:'Original opposite-bank exact source plus combined macro/roof filter arm'};
const asrt=(condition,message)=>{if(!condition)throw Error(message)};
window.addEventListener('unhandledrejection', e=>state.errors.push(String(e.reason?.stack??e.reason)));
window.addEventListener('error', e=>state.errors.push(String(e.error?.stack??e.message)));
const phone=new URLSearchParams(location.search).get('phone')==='1';const tier=phone?'phone':'desktop';
const cfg=await fetch('./config.json').then(r=>r.json()).then(x=>x[tier]);
const reference=await fetch('./stock-source.json.gz').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()).then(x=>x[phone?1:0]);
const width=960,height=600;
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setSize(width,height);renderer.setPixelRatio(1);
renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;document.body.append(renderer.domElement);
const sun=uniform(new THREE.Vector3(0,1,0)),under=uniform(new THREE.Color()),lamps=uniform(0),tide=uniform(0),bolt=vec4(0),strength=uniform(0),diagnostic=uniform(0),roofStrength=uniform(0);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,width/height,.1,9000);
const stockBG=new THREE.Color();
const zenith=uniform(new THREE.Color()), skyLine=uniform(new THREE.Color()), glow=uniform(new THREE.Color()), strip=uniform(new THREE.Color()), rain=uniform(0);
const exposure=uniform(1.32*1.04*Math.pow(2,-1.5));
const gradeTone={contrast:uniform(.63*.5),saturation:uniform(1.12),corners:uniform(.46),shadow:vec3(.8,1,1.16),light:vec3(1.04,1,.95)};
let terrain,domeMesh,pipeline;
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
const attrBytes=a=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
let stock,art,current='above';
const warm={under:[1.34,1.39,1.59],skyline:[2.48,2.43,2.38],zenith:[.58,.91,1.72],glow:[1.53,.9,.42],strip:[.3,.18,.05],far:.025};
function day(clock){
 // Exact dry interpolation used in original HarbourLight.follow + hourAt.
 asrt(clock>=9.5&&clock<=16.2,'This pilot is daytime only');
 const a=sourceHours.noon,b=clock<=12.5?sourceHours.noon:warm;
 const t=clock<=12.5?0:THREE.MathUtils.smoothstep(clock,12.5,16.2);
 const blend=(x,y)=>x.map((v,i)=>v*(1-t)+y[i]*t);
 sun.value.fromArray(toSun(hourAt(clock)));under.value.setRGB(...blend(a.under,b.under));lamps.value=a.far*(1-t)+b.far*t;
 stockBG.setRGB(...blend(a.skyline,b.skyline));skyLine.value.setRGB(...blend(a.skyline,b.skyline));zenith.value.setRGB(...blend(a.zenith,b.zenith));glow.value.setRGB(...blend(a.glow,b.glow));strip.value.setRGB(...blend(a.strip,b.strip));state.light={clock,rain:0,tide:0,sun:sun.value.toArray(),under:under.value.toArray(),lamps:lamps.value,constantBackgroundSkyline:stockBG.toArray(),exposure:exposure.value,curve:'Exact extracted stock darkGrade fixed eye -1.5 stops, no dynamic meter/grain/glow/temporal, actual stock terrain and harbour surface + daylight sky; no clouds/night/foreground' };
}
function lens(id,delta=0){
 const c=cfg.cameras.find(x=>x.id===id);asrt(c,'unknown source lens');current=id;
 camera.position.fromArray(c.eye);camera.fov=c.fov;camera.lookAt(new THREE.Vector3(...c.target));
 // Tiny fixed yaw-offset diagnostic on identical source lens, no player change.
 if(delta!==0)camera.rotateY(delta);
 camera.updateProjectionMatrix();camera.updateMatrixWorld();day(c.hour);
 state.lens=id;state.camera={source:c,actualPosition:camera.position.toArray(),quat:camera.quaternion.toArray(),fov:camera.fov,yawOffset:delta};
}
async function geometryGuard(){
 const a=stock.geometry,b=art.geometry,k=['position','normal','iHarbour','iPlot','iTurn','iEast','iWest'];
 asrt(a.instanceCount===(phone?3934:7104)&&b.instanceCount===a.instanceCount&&a.index.count===24&&b.index.count===24,'native instance/tri count');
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
 const mask=b.getAttribute('iMacro').array,ids=[];for(let i=0;i<mask.length;i++){asrt(mask[i]===0||mask[i]===1,'bad selector');if(mask[i])ids.push(i)}
 asrt(eq(ids,cfg.selectedIndices),'wrong source target list');
 const stockTerrain={material:stock.material.constructor.name,depthWrite:stock.material.depthWrite,depthTest:stock.material.depthTest,renderOrder:stock.renderOrder,frustumCulled:stock.frustumCulled};
 const candTerrain={material:art.material.constructor.name,depthWrite:art.material.depthWrite,depthTest:art.material.depthTest,renderOrder:art.renderOrder,frustumCulled:art.frustumCulled};
 asrt(JSON.stringify(stockTerrain)===JSON.stringify(candTerrain),'draw/cull contract mutated');
 return {attributes:h,stockInstances:a.instanceCount,candidateInstances:b.instanceCount,stockIndicesPerInstance:a.index.count,candidateIndicesPerInstance:b.index.count,triangles:a.instanceCount*a.index.count/3,selectorIndices:ids,selectorBytes:mask.byteLength,selectorSHA256:await digest(attrBytes(b.getAttribute('iMacro'))),nativeDrawContract:stockTerrain};
}
const begin=performance.now();
try{
 state.tier=tier;state.stage='init';await renderer.init();state.backend=renderer.backend.isWebGPUBackend?'WebGPU':'other';asrt(state.backend==='WebGPU','Actual WebGPU required');
 state.stage='build real stock';stock=oppositeBank(sun,under,lamps,phone,renderer.reversedDepthBuffer,tide,bolt);
 state.stage='build same native macro twin';art=oppositeBankCombined(sun,under,lamps,phone,renderer.reversedDepthBuffer,tide,bolt,cfg.selectedIndices,strength,diagnostic,roofStrength,phone); 
 state.stage='verify full native geometry';state.geometry=await geometryGuard();scene.add(stock,art);lens('above');
 state.stage='build actual original mountain terrain and sky dome';
 terrain=mountains({sun,air:under,sky:skyLine,glow,rain,lamps,strike:bolt},phone,renderer.reversedDepthBuffer);
 // Original HarbourLight.behind daylight expressions without clouds/night/bolt.
 const sky=d=>{
   const up=clamp(d.y,0,1),to=max(dot(normalize(d),sun),0),low=exp(up.mul(-3.8));
   const horizonStrip=strip.mul(exp(up.mul(-19))).mul(to.mul(.75).add(.25)).mul(smoothstep(-.14,0,d.y));
   const base=mix(zenith,skyLine,low).add(horizonStrip);
   const sunset=glow.mul(pow(to,6).mul(.55).add(pow(to,90).mul(1.6))).mul(low.mul(.8).add(.2));
   return harbour(base.add(sunset),cameraPosition,d,sun,under,skyLine,lamps,tide,vec4(0),bolt,{rain,glow});
 };
 domeMesh=dome(sky,renderer.reversedDepthBuffer);scene.add(terrain,domeMesh);
 state.context={terrainName:terrain.name,terrainTriangles:terrain.geometry.index.count/3,domeName:domeMesh.name,domeTriangles:domeMesh.geometry.index.count/3,terrainRenderOrder:terrain.renderOrder,domeRenderOrder:domeMesh.renderOrder,terrainDepthWrite:terrain.material.depthWrite,domeDepthWrite:domeMesh.material.depthWrite};
 const scenePass=pass(scene,camera);const light=scenePass.getTextureNode('output').rgb;
 pipeline=new THREE.RenderPipeline(renderer);pipeline.outputColorTransform=false;
 // Fixed grade reproduces original curve function but not dynamic full game
 // meter; diagnostic mask bypasses display grading, same native draw geometry.
 pipeline.outputNode=vec4(mix(darkGrade(light.mul(exposure),gradeTone),light,clamp(diagnostic,0,1)),1);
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
 window.previewFrame=async(mode,id='above',yaw=0)=>{
   lens(id,yaw);stock.visible=mode==='stock';art.visible=!stock.visible;strength.value=mode==='candidate'||mode==='macro-only'?1:0;roofStrength.value=mode==='candidate'||mode==='roof-only'?1:0;diagnostic.value=mode==='mask'?1:mode==='roof-mask'?2:0;
   scene.background=diagnostic.value>=1?new THREE.Color(0):stockBG;terrain.visible=diagnostic.value<1;domeMesh.visible=diagnostic.value<1;
   pipeline.render();await queue.onSubmittedWorkDone();
   const f={mode,id,yaw,triangleCount:renderer.info.render.triangles,drawCalls:renderer.info.render.drawCalls,elapsed:performance.now()-begin,camera:state.camera,light:state.light};state.frames.push(f);return f;
 };
 state.stage='render original stock';await window.previewFrame('stock','above');
 state.stage='compile exact macro variant with strength 0';await window.previewFrame('noop','above');
 state.stage='GPU immutable attribute parity';state.gpuGeometry=await gpu();
 await window.previewFrame('stock','above');state.stage='ready stock';
}catch(e){state.stage='failed';state.failure=String(e.stack??e);console.error(e)}
