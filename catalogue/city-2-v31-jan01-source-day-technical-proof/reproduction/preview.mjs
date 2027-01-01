import * as THREE from 'three/webgpu';import {float,uniform} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';
import {toGeometry} from './source/src/page/draw.ts';
import {Whole,Joined} from './source/src/draw/whole.ts';
const state=window.preview={stage:'start',errors:[],returns:[]};
window.addEventListener('unhandledrejection', e=>state.errors.push(String(e.reason?.stack??e.reason)));
const assert=(yes,why)=>{if(!yes)throw Error(why)};
const b64=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const q=new URLSearchParams(location.search),name=q.get('lens')??'zone-golden-carp',w=+(q.get('w')??1280),h=+(q.get('h')??800);
const scale=+(q.get('fixedScale')??2);assert(scale===1||scale===2,'fixed single-sample scale');
const lightMode=q.get('light')??'diagnostic',sourceDay=lightMode==='source-day'||lightMode==='source-light',sourcePostprocess=lightMode==='source-day',retaining=name.endsWith('-retaining'),matched=q.get('matched')==='1',sourceTier=q.get('tier')==='phone'?'phone':'desktop';
const fetchGz=async path=>await fetch(path).then(r=>{if(!r.ok)throw Error('data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
const data=await fetchGz('./'+name+'.json.gz');
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
try{
 state.stage='renderer init';await renderer.init();assert(renderer.backend.isWebGPUBackend,'actual WebGPU required');
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(data.camera.fov,data.viewOffset.virtualWidth/data.viewOffset.virtualHeight,data.camera.near??.1,2400);camera.position.fromArray(data.camera.eye);camera.lookAt(new THREE.Vector3(...data.camera.target));camera.setViewOffset(data.viewOffset.virtualWidth*scale,data.viewOffset.virtualHeight*scale,data.viewOffset.x*scale,data.viewOffset.y*scale,data.viewOffset.width*scale,data.viewOffset.height*scale);assert(w===data.viewOffset.width*scale&&h===data.viewOffset.height*scale,'exact native sample dimensions');camera.updateMatrixWorld();
 let material,draw,day,lit,terrainMat;const retainAmount=uniform(0),retainStyle=uniform(0),retainCone=uniform(2*Math.tan(data.camera.fov*Math.PI/360)/data.viewOffset.virtualHeight);
 if(sourceDay){
  state.stage='exact-packed-source-Day-load';
  const [{Day,outsideOf},{TIERS},{roofPicture},{Pools},{waterSheet},light,env,camReceipts]=await Promise.all([import('./source/pages/city/day.ts'),import('./source/src/render/tier.ts'),import('./source/src/look/light/kowloon/roofs.ts'),import('./source/src/zone/city/pools.ts'),import('./source/src/page/water.ts'),fetchGz('./exact-source-light.json.gz'),fetchGz('./source-light-environment.json.gz'),fetch('./current-cameras.json').then(r=>r.json())]);
  light.cells=b64(light.cells,Uint8Array);
  day=new Day(light);
  day.now=q.get('hour')==='noon'?'noon':'evening';
  lit=day.shines;material=cityWalls(data.palette,lit);if(env.lamps.length)day.pools=new Pools([{lamps:env.lamps}]);state.sourceRoofAtlas='loading';const roofs=await roofPicture().catch(e=>{state.roofAtlasError=String(e);return undefined;});state.sourceRoofAtlas=roofs?.isCompressedTexture?'exact compressed public source atlas':'original source fallback no atlas';
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  const look=day.look(material,roofs)(renderer,scene,camera,TIERS[sourceTier]);
  const hero=data.camera.hero??camReceipts.rows.find(x=>x.id.replaceAll('/','-')===name.replace('-retaining',''))?.hero;assert(hero,'source hero/mark camera');look.light(hero);scene.add(waterSheet(env.waters));state.sourceWater=env.waters.length;state.sourceStairLamps=env.lamps.length;state.sourceTier=sourceTier;if(sourcePostprocess){draw=()=>{if(matched&&day.dark)day.dark.tone.time.value=0;day.dark?.tick(matched?0:1/60);look.draw()};}else{renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;day.outside.value=outsideOf(data.camera.eye,light);draw=()=>renderer.render(scene,camera);}
  state.lightingProfile='Exact public release packed light cells, original Day.look source ambient/sun/fog/horizon/background, '+(sourcePostprocess?'original source Dark postprocess':'direct controlled ACES display instead of source Dark postprocess')+', original hour setting. Original source water and stair lamps included; source roof atlas when supported. No live district dressing/characters, no-near source material; not gameplay.';
 }else{
  scene.background=new THREE.Color(0x758b9b);scene.add(new THREE.HemisphereLight(0xd6e6ff,0x5c4835,2.3));const sun=new THREE.DirectionalLight(0xffedce,3.1);sun.position.set(-80,350,120);scene.add(sun);
  lit=float(.55);material=cityWalls(data.palette,lit);draw=()=>renderer.render(scene,camera);
  state.lightingProfile='Fixed diagnostic hemisphere+sun and ACES, identical H22 diagnostic lighting; native source wall/land material graph but not original game lighting.';
 }
 if(retaining)terrainMat=cityWalls(data.palette,lit,undefined,true,retainAmount,retainStyle,false,retainCone);
 const whole=new Whole(material,new Map(data.rows.map(r=>[r.id,r.stockRoom])),'Exact current source FAR context, unmodified original mesh');
 for(const row of data.rows){const x=row.stock;const g=toGeometry({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:x.paint?b64(x.paint,Uint8Array):undefined,idx:b64(x.idx,Uint32Array),at:x.at});if(retaining)g.setAttribute('retainingLand',new THREE.BufferAttribute(row.mask?b64(row.mask,Float32Array):new Float32Array(row.stockRoom.vertices),1));whole.add(row.id,g,x.at);g.dispose();}
 scene.add(whole.mesh);assert(whole.mesh instanceof Joined,'real native source Joined required');
 const device=renderer.backend.device,queue=device.queue;const info=device.adapterInfo;state.adapterInfo=info?Object.fromEntries(['vendor','architecture','device','description','backend','isFallbackAdapter'].map(k=>[k,info[k]])):null;state.pipelineSamples=[];for(const key of ['createRenderPipeline','createRenderPipelineAsync']){const old=device[key];device[key]=function(desc){state.pipelineSamples.push(desc.multisample?.count??1);return Reflect.apply(old,this,[desc]);};}assert(renderer.samples===0,'hardware MSAA disabled in comparison');
 const attribs=Object.entries({index:whole.mesh.geometry.index,...whole.mesh.geometry.attributes});
 const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
 const readGpu=async()=>{let r={};for(const [name,a] of attribs){const src=renderer.backend.get(a).buffer;assert(src&&src.usage&GPUBufferUsage.COPY_SRC,'real GPU bytes required '+name);const dst=device.createBuffer({size:src.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});const enc=device.createCommandEncoder();enc.copyBufferToBuffer(src,0,dst,0,src.size);queue.submit([enc.finish()]);await dst.mapAsync(GPUMapMode.READ);r[name]={bytes:src.size,sha256:await digest(dst.getMappedRange())};dst.unmap();dst.destroy();}return r;};
 const render=async()=>{draw();await queue.onSubmittedWorkDone();for(let i=0;i<2;i++)await Promise.race([new Promise(r=>requestAnimationFrame(()=>r())),new Promise(r=>setTimeout(r,50))]);};
 state.geometryCells=data.rows.length;state.geometryTriangles=data.rows.reduce((a,x)=>a+x.triangles,0);state.camera=data.camera;state.pin=data.nativeInfo.source;state.light=lightMode;state.sourcePostprocess=sourcePostprocess;state.stage='prewarm-original-source';
 if(retaining){state.stage='prewarm-original-amount-zero-attribute';whole.mesh.material=terrainMat;retainAmount.value=0;await render();whole.mesh.material=material;}
 await render();state.firstNativeFrameCompleted=true;state.stage='proof-after-first-native-frame';if(matched&&sourcePostprocess&&day?.dark){day.dark.hold(1);state.filmControl='stock exposure held via source Dark.hold(1), fixed source grain phase, fixed camera. Desktop source temporal accumulation/phone source FXAA remain live; not strict pixel mask proof.';}
 const initial=await readGpu();state.gpuInitial=initial;state.cpuInitial={};for(const [name,a] of attribs){const buf=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);state.cpuInitial[name]={bytes:buf.byteLength,sha256:await digest(buf)};}assert(JSON.stringify(initial)===JSON.stringify(state.cpuInitial),'initial actual GPU and CPU buffers do not match');
 state.retired=whole.tick(renderer);assert(state.retired,'native arrays retire');assert(attribs.every(([,a])=>a.array.byteLength===0),'CPU arrays retired');
 state.stage='source-stock-ready';
 window.previewFrame=async mode=>{
   assert(mode==='stock'||retaining&&['retaining-noop','retaining-a','retaining-b'].includes(mode),'valid source mode');
   if(retaining){whole.mesh.material=mode==='stock'?material:terrainMat;retainAmount.value=mode==='retaining-a'||mode==='retaining-b'?1:0;retainStyle.value=mode==='retaining-b'?1:0;}
   await render();
   const actual=await readGpu();assert(JSON.stringify(actual)===JSON.stringify(initial),'stock GPU byte mutation');
   let linear;
   // Original city Day path has its own post-process and is not passed through ACES. Read exact
   // same native scene-pass when possible; not assumed equivalent to H22 fixed ACES RGBA16F.
   if(!sourcePostprocess){const target=renderer._getFrameBufferTarget();assert(target?.isPostProcessingRenderTarget&&target.samples===0&&target.width===w&&target.height===h,'same actual native ACES intermediary unavailable');const raw=await renderer.readRenderTargetPixelsAsync(target,0,0,w,h);assert(raw.byteLength===w*h*8,'native pre-tonemap byte size');linear={format:'rgba16float',bytes:raw.byteLength,sha256:await digest(raw.buffer)};}
   const receipt={mode,actual,linear,draws:whole.mesh.draws,retired:whole.tick(renderer),actualPipelineSamples:state.pipelineSamples};
   state.returns.push(receipt);state.stage='ready';return receipt;
 };
 state.lens=name;state.pin=data.nativeInfo.source;state.geometryCells=data.rows.length;state.geometryTriangles=data.rows.reduce((a,x)=>a+x.triangles,0);state.camera=data.camera;state.backend='WebGPU';state.fixedScale=scale;state.outerRendererHardwareMSAA=false;state.sourcePostprocessSamplePolicy=sourcePostprocess?(sourceTier==='phone'?'source phone scenePass MSAA4 + FXAA':'source desktop temporal AA/ambient occlusion'):'single sample direct native';state.displayVirtualHeight=data.viewOffset.virtualHeight;state.nativeRenderWidth=w;state.nativeRenderHeight=h;state.scope=data.scope??data.camera.scope;state.retaining=retaining;state.matched=matched;state.light=lightMode;state.exactSourceLight=sourceDay;state.sourcePostprocess=sourcePostprocess;
 await window.previewFrame('stock');
}catch(e){state.errors.push(String(e?.stack??e));state.stage='failed';}
