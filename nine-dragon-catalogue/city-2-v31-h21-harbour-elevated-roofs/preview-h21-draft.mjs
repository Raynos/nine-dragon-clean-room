import * as THREE from 'three/webgpu';
import { uniform, vec4, vec3, float, pass, mix, clamp, exp, dot, pow, max, smoothstep, cameraPosition,normalize } from 'three/tsl';
import { oppositeBank, harbour, waterfront, coast } from './source/src/look/light/harbour.ts';
import { pavement } from './source/src/look/light/kowloon/pavement.ts';
import { dome } from './source/pages/city/dome.ts';
import { mountains } from './source/src/look/light/kowloon/mountains.ts';
import { darkGrade } from './dark-grade-exact.ts';
import { oppositeBankCombined } from './source/src/look/light/harbour-h20.ts';
import { oppositeBankCombinedH21 } from './source/src/look/light/harbour-h21.ts';
import { hourAt, toSun } from './source/src/look/light/hours.ts';
import { HOURS as sourceHours } from './source/pages/city/hours.ts';

const state=window.preview={stage:'boot',errors:[],frames:[],source:'H21 draft current source structural elevated plant/tower/hip arm over actual H20 unchanged baseline'};
const asrt=(condition,message)=>{if(!condition)throw Error(message)};
window.addEventListener('unhandledrejection', e=>state.errors.push(String(e.reason?.stack??e.reason)));
window.addEventListener('error', e=>state.errors.push(String(e.error?.stack??e.message)));
const phone=new URLSearchParams(location.search).get('phone')==='1';const tier=phone?'phone':'desktop';
const cfg=await fetch('./config.json').then(r=>r.json()).then(x=>x[tier]);
const reference=await fetch('./stock-source.json.gz').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()).then(x=>x[phone?1:0]);
const width=960,height=600;
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setSize(width,height);renderer.setPixelRatio(1);
renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;document.body.append(renderer.domElement);
const sun=uniform(new THREE.Vector3(0,1,0)),under=uniform(new THREE.Color()),lamps=uniform(0),tide=uniform(0),bolt=vec4(0),strength=uniform(0),diagnostic=uniform(0),roofStrength=uniform(0),elevatedStrength=uniform(0);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,width/height,.1,9000);
const stockBG=new THREE.Color();
const zenith=uniform(new THREE.Color()), skyLine=uniform(new THREE.Color()), glow=uniform(new THREE.Color()), strip=uniform(new THREE.Color()), rain=uniform(0);
const exposure=uniform(1.32*1.04*Math.pow(2,-1.5));
const gradeTone={contrast:uniform(.63*.5),saturation:uniform(1.12),corners:uniform(.46),shadow:vec3(.8,1,1.16),light:vec3(1.04,1,.95)};
let terrain,domeMesh,pipeline,groundMap,lots;
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
const attrBytes=a=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
let stock,base20,art,current='above';
const warm={under:[1.34,1.39,1.59],skyline:[2.48,2.43,2.38],zenith:[.58,.91,1.72],glow:[1.53,.9,.42],strip:[.3,.18,.05],far:.025};
const dark={zenith:[.013,.022,.049],skyline:[.125,.123,.212],under:[.077,.086,.145],glow:[0,0,0],strip:[.06,.025,.009],cloud:.42,far:.81};
const dawn={zenith:[.24,.36,.69],skyline:[1.12,.94,.93],under:[.57,.57,.70],glow:[1.62,.84,.39],strip:[1.84,.69,.27],cloud:.46,far:.31};
// Exact source paint/follow interpolation from pages/city/harbour-light.ts;
// subset excludes clouds, stars, moon and lightning. Fixed source grade.
const times=[[4.6,dark],[6.3,dawn],[9.5,sourceHours.noon],[12.5,sourceHours.noon],[16.2,warm],[18.5,sourceHours.evening],[20,dark]];
function day(clock,wetness=0){
 let i=1;while(i<times.length-1&&clock>times[i][0])i++;
 const [begin,a]=times[i-1],[end,b]=times[i],t=THREE.MathUtils.smoothstep(clock,begin,end);
 const wet=Math.min(1,wetness*.57),storm=Math.max(0,wetness-1),blend=(x,y,k)=>x*(1-k)+y*k;
 const tint=(out,x,y,cloud)=>{const r=blend(x[0],y[0],t),g=blend(x[1],y[1],t),blue=blend(x[2],y[2],t),grey=(.25*r+.55*g+.2*blue)*(1-.29*storm);out.setRGB(blend(r,.85*grey+cloud,wet),blend(g,.92*grey+.74*cloud,wet),blend(blue,1.15*grey+1.1*cloud,wet));};
 rain.value=wetness;
 tint(zenith.value,a.zenith,b.zenith,.065);tint(skyLine.value,a.skyline,b.skyline,.086);stockBG.copy(skyLine.value);
 tint(under.value,a.under,b.under,.016);tint(glow.value,a.glow,b.glow,0);tint(strip.value,a.strip,b.strip,0);
 glow.value.multiplyScalar(1-.85*wet);strip.value.multiplyScalar(1-.72*wet);
 lamps.value=blend(a.far,b.far,t);
 const direct=THREE.MathUtils.smoothstep(clock,4.6,6.3)*(1-THREE.MathUtils.smoothstep(clock,18.5,20));
 sun.value.fromArray(toSun(hourAt(clock))).multiplyScalar(direct*(1-Math.min(1,wetness)*.05));
 // Night comparison maintains identical fixed grade and uses a disclosed
 // fixed 1 EV exposure for both modes to make night material legible.
 exposure.value=1.32*1.04*Math.pow(2,clock>=20?0:-1.5);
 state.light={clock,rain:wetness,tide:0,sun:sun.value.toArray(),under:under.value.toArray(),lamps:lamps.value,constantBackgroundSkyline:stockBG.toArray(),exposure:exposure.value,curve:'Exact source darkGrade; fixed exposure, no dynamic meter/grain/glow/clouds/stars/moon or foreground; current original mountains, shores, traffic and harbour surface'};
}
function lens(id,delta=0){
 const sourceId=id.startsWith('cross')?'cross':id.startsWith('left')?'left':id.startsWith('south')?'south':'above';const c=cfg.cameras.find(x=>x.id===sourceId);asrt(c,'unknown source lens');current=id;
 camera.position.fromArray(c.eye);camera.fov=c.fov;camera.lookAt(new THREE.Vector3(...c.target));
 if(id.includes('motion'))delta+=.004;
 if(delta!==0)camera.rotateY(delta);
 camera.updateProjectionMatrix();camera.updateMatrixWorld();day(id.includes('night')?22:id.endsWith('-day')?14:c.hour,id.includes('wet')?1.25:id.endsWith('-day')?0:c.rain);
 state.lens=id;state.camera={source:c,actualPosition:camera.position.toArray(),quat:camera.quaternion.toArray(),fov:camera.fov,yawOffset:delta};
}
async function geometryGuard(){
 const a=stock.geometry,b=art.geometry,c=base20.geometry,k=['position','normal','iHarbour','iPlot','iTurn','iEast','iWest','iReturn'];
 asrt(a.instanceCount===cfg.sourceGeometryCount&&b.instanceCount===a.instanceCount&&a.index.count===cfg.sourceIndexCount&&b.index.count===cfg.sourceIndexCount&&c.instanceCount===a.instanceCount&&c.index.count===a.index.count,'native instance/tri count');
 const rowAttrs={iHarbour:reference.rows.flatMap(r=>[...r.center,r.seed]),iPlot:reference.rows.flatMap(r=>[...r.size,r.pier]),iTurn:reference.rows.flatMap(r=>[...r.turn,r.velocity,r.part]),iEast:reference.rows.flatMap(r=>r.east),iWest:reference.rows.flatMap(r=>r.west),iReturn:reference.rows.map(r=>r.returnSide),position:reference.basePositions,normal:reference.baseNormals,index:reference.indices};
 const h=[];
 for(const name of [...k,'index']){
  const x=name==='index'?a.index:a.getAttribute(name),y=name==='index'?b.index:b.getAttribute(name),z=name==='index'?c.index:c.getAttribute(name);
  asrt(x.array.constructor===y.array.constructor&&x.itemSize===y.itemSize&&x.normalized===y.normalized,name+' metadata');
  asrt(eq(attrBytes(x),attrBytes(y))&&eq(attrBytes(x),attrBytes(z)),name+' source H20/H21 candidate differs');
  asrt(eq([...x.array],rowAttrs[name]),name+' current exact CPU source register mismatch');
  h.push({name,sha256:await digest(attrBytes(x)),bytes:attrBytes(x).length,count:x.count,type:x.array.constructor.name,itemSize:x.itemSize,normalized:x.normalized,exactStockCandidate:true,exactSourceRegister:true});
 }
 asrt(a.getAttribute('iMacro')===undefined,'original stock mutated');
 const mask=b.getAttribute('iMacro').array,ids=[];for(let i=0;i<mask.length;i++){asrt(mask[i]===0||mask[i]===1,'bad selector');if(mask[i])ids.push(i)}
 asrt(eq(ids,cfg.selectedIndices)&&eq(attrBytes(b.getAttribute('iMacro')),attrBytes(c.getAttribute('iMacro'))),'wrong H20 source target list');
 const elevated=b.getAttribute('iElevatedAudit').array,elevatedIds=[];
 for(let i=0;i<elevated.length;i++){asrt(elevated[i]===(cfg.elevatedClassByIndex[i]??0),'wrong H21 source class');if(elevated[i])elevatedIds.push(i);}
 asrt(eq(elevatedIds,cfg.elevatedSelectedIndices),'wrong exact H21 elevated source IDs');
 asrt(!a.getAttribute('iElevatedAudit')&&!c.getAttribute('iElevatedAudit'),'stock/H20 elevated audit contamination');
 const stockTerrain={material:stock.material.constructor.name,depthWrite:stock.material.depthWrite,depthTest:stock.material.depthTest,renderOrder:stock.renderOrder,frustumCulled:stock.frustumCulled};
 const candTerrain={material:art.material.constructor.name,depthWrite:art.material.depthWrite,depthTest:art.material.depthTest,renderOrder:art.renderOrder,frustumCulled:art.frustumCulled};
 asrt(JSON.stringify(stockTerrain)===JSON.stringify(candTerrain),'draw/cull contract mutated');
 return {attributes:h,stockInstances:a.instanceCount,candidateInstances:b.instanceCount,stockIndicesPerInstance:a.index.count,candidateIndicesPerInstance:b.index.count,triangles:a.instanceCount*a.index.count/3,selectorIndices:ids,selectorBytes:mask.byteLength,selectorSHA256:await digest(attrBytes(b.getAttribute('iMacro'))),nativeDrawContract:stockTerrain,elevatedSelectorIndices:elevatedIds,elevatedAuditSHA256:await digest(attrBytes(b.getAttribute('iElevatedAudit'))),elevatedCPUAuditBytes:elevated.byteLength};
}
const begin=performance.now();
try{
 state.tier=tier;state.stage='init';await renderer.init();state.backend=renderer.backend.isWebGPUBackend?'WebGPU':'other';asrt(state.backend==='WebGPU','Actual WebGPU required');
 state.stage='build current authoritative waterfront and original pavement';lots=waterfront(phone);groundMap=pavement(lots,phone,coast);const lotHash=await digest(new TextEncoder().encode(JSON.stringify(lots)));const groundHash=await digest(groundMap.image.data);
 const duplicateLots=waterfront(phone),duplicateLotHash=await digest(new TextEncoder().encode(JSON.stringify(duplicateLots))),duplicateGround=pavement(duplicateLots,phone,coast),duplicateGroundHash=await digest(duplicateGround.image.data);
 asrt(lotHash===duplicateLotHash && groundHash===duplicateGroundHash,'independent current browser waterfront/pavement differs');
 const cpuGround=new Uint8Array(await fetch('./'+tier+'-pavement.bin.gz').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
 asrt(await digest(cpuGround)===cfg.sourcePavementSHA256&&cpuGround.length===groundMap.image.data.length,'CPU original pavement fixture invalid');
 let changedBytes=0,maxRGB=0,sum=0;const channelChanges=[0,0,0,0],actualGround=groundMap.image.data;
 for(let i=0;i<cpuGround.length;i++){const delta=Math.abs(cpuGround[i]-actualGround[i]);if(delta){changedBytes++;maxRGB=Math.max(maxRGB,delta);sum+=delta;channelChanges[i%4]++;}}
 state.crossEngineIdentity={nativeCPUPreciseWaterfrontHash:cfg.sourceWaterfrontPreciseLotHash,actualBrowserPreciseWaterfrontHash:lotHash,preciseDoubleHashExact:lotHash===cfg.sourceWaterfrontPreciseLotHash,browserIndependentWaterfrontExact:true,nativeCPUPavementSHA256:cfg.sourcePavementSHA256,actualBrowserPavementSHA256:groundHash,browserIndependentPavementExact:true,CPUOriginalPavementChangedBytes:changedBytes,CPUOriginalPavementMaxLSB:maxRGB,CPUOriginalPavementChannelChanges:channelChanges,CPUOriginalPavementSumLSB:sum};
 duplicateGround.dispose();
 state.stage='build real current stock';stock=oppositeBank(sun,under,lamps,phone,renderer.reversedDepthBuffer,tide,bolt,lots);
 state.stage='build exact prior H20 current source baseline';base20=oppositeBankCombined(sun,under,lamps,phone,renderer.reversedDepthBuffer,tide,bolt,lots,cfg.selectedIndices,strength,diagnostic,roofStrength,phone,true);
 state.stage='build independent H21 elevated structural candidate';art=oppositeBankCombinedH21(sun,under,lamps,phone,renderer.reversedDepthBuffer,tide,bolt,lots,cfg.selectedIndices,strength,diagnostic,roofStrength,phone,true,cfg.elevatedSelectedIndices,elevatedStrength); 
 state.stage='verify full native geometry';state.geometry=await geometryGuard();asrt(lotHash===await digest(new TextEncoder().encode(JSON.stringify(lots))),'authoritative waterfront mutated');asrt(state.crossEngineIdentity.browserIndependentWaterfrontExact&&state.crossEngineIdentity.browserIndependentPavementExact,'current browser original source identity differs');scene.add(stock,base20,art);lens('above');
 state.stage='build actual original mountain terrain and sky dome';
 terrain=mountains({sun,air:under,sky:skyLine,glow,rain,lamps,strike:bolt},phone,renderer.reversedDepthBuffer);
 // Original HarbourLight.behind daylight expressions without clouds/night/bolt.
 const sky=d=>{
   const up=clamp(d.y,0,1),to=max(dot(normalize(d),sun),0),low=exp(up.mul(-3.8));
   const horizonStrip=strip.mul(exp(up.mul(-19))).mul(to.mul(.75).add(.25)).mul(smoothstep(-.14,0,d.y));
   const base=mix(zenith,skyLine,low).add(horizonStrip);
   const sunset=glow.mul(pow(to,6).mul(.55).add(pow(to,90).mul(1.6))).mul(low.mul(.8).add(.2));
   return harbour(base.add(sunset),cameraPosition,d,sun,under,skyLine,lamps,tide,vec4(0),bolt,{rain,glow,pavement:groundMap});
 };
 domeMesh=dome(sky,renderer.reversedDepthBuffer);scene.add(terrain,domeMesh);
 state.context={crossEngineIdentity:state.crossEngineIdentity,sourcePavementSHA256:groundHash,sourcePavementWidth:groundMap.image.width,sourcePavementHeight:groundMap.image.height,authoritativeLotHash:lotHash,sourcePavementSharedInBothModes:true,terrainName:terrain.name,terrainTriangles:terrain.geometry.index.count/3,domeName:domeMesh.name,domeTriangles:domeMesh.geometry.index.count/3,terrainRenderOrder:terrain.renderOrder,domeRenderOrder:domeMesh.renderOrder,terrainDepthWrite:terrain.material.depthWrite,domeDepthWrite:domeMesh.material.depthWrite};
 const scenePass=pass(scene,camera);const light=scenePass.getTextureNode('output').rgb;
 pipeline=new THREE.RenderPipeline(renderer);pipeline.outputColorTransform=false;
 // Fixed grade reproduces original curve function but not dynamic full game
 // meter; diagnostic mask bypasses display grading, same native draw geometry.
 pipeline.outputNode=vec4(mix(darkGrade(light.mul(exposure),gradeTone),light,clamp(diagnostic,0,1)),1);
 const device=renderer.backend.device,queue=device.queue;
 const gpu=async()=>{
   const rows=[];for(const name of ['position','normal','iHarbour','iPlot','iTurn','iEast','iWest','iReturn','index']){
     const x=name==='index'?stock.geometry.index:stock.geometry.getAttribute(name),y=name==='index'?art.geometry.index:art.geometry.getAttribute(name),z=name==='index'?base20.geometry.index:base20.geometry.getAttribute(name);
     const xb=renderer.backend.get(x)?.buffer,yb=renderer.backend.get(y)?.buffer,zb=renderer.backend.get(z)?.buffer;
     if(!xb||!yb||!zb||!(xb.usage&GPUBufferUsage.COPY_SRC)||!(yb.usage&GPUBufferUsage.COPY_SRC)||!(zb.usage&GPUBufferUsage.COPY_SRC)||xb.size%4||yb.size%4||zb.size%4){
       rows.push({name,available:false,reason:'backend geometry buffer readback unavailable'});continue;
     }
     const get=async source=>{const dest=device.createBuffer({size:source.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});const enc=device.createCommandEncoder();enc.copyBufferToBuffer(source,0,dest,0,source.size);queue.submit([enc.finish()]);await dest.mapAsync(GPUMapMode.READ);const bytes=new Uint8Array(dest.getMappedRange()).slice();dest.unmap();dest.destroy();return bytes;};
     const a=await get(xb),b=await get(yb),c=await get(zb);asrt(eq(a,b)&&eq(a,c),name+' GPU original/H20/H21 geometry differs');rows.push({name,available:true,bytes:a.length,sha256:await digest(a),exact:true});
   }return rows;
 };
 window.previewFrame=async(mode,id='above',yaw=0)=>{
   lens(id,yaw);stock.visible=mode==='stock';base20.visible=mode==='h20';art.visible=!stock.visible&&!base20.visible;
   strength.value=mode==='candidate'||mode==='h20'||mode==='h21-zero'?1:0;roofStrength.value=strength.value;elevatedStrength.value=mode==='candidate'||mode==='elevated-only'?1:0;
   diagnostic.value=({'h20-mask':1,'h20-roof-mask':2,'podium-mask':3,'upper-flats-mask':4,'elevated-mask':5,'plant-mask':6,'tower-mask':7,'hip-mask':8,'elevated-roof-mask':9})[mode]??0;
   scene.background=diagnostic.value>=1?new THREE.Color(0):stockBG;terrain.visible=diagnostic.value<1;domeMesh.visible=diagnostic.value<1;
   pipeline.render();await queue.onSubmittedWorkDone();
   const f={mode,id,yaw,triangleCount:renderer.info.render.triangles,drawCalls:renderer.info.render.drawCalls,elapsed:performance.now()-begin,camera:state.camera,light:state.light};state.frames.push(f);return f;
 };
 state.stage='render original stock';await window.previewFrame('stock','above');
 state.stage='compile actual H20 current baseline';await window.previewFrame('h20','above');
 state.stage='compile H21 zero elevation current baseline';await window.previewFrame('h21-zero','above');
 state.stage='compile H21 active structural candidate';await window.previewFrame('candidate','above');
 state.stage='GPU immutable attribute parity';state.gpuGeometry=await gpu();
 await window.previewFrame('stock','above');state.stage='ready stock';
}catch(e){state.stage='failed';state.failure=String(e.stack??e);console.error(e)}
