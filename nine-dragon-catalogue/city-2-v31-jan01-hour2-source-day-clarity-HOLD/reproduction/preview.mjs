import * as THREE from 'three/webgpu';import {uniform,vec4,output,time} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';
import {toGeometry} from './source/src/page/draw.ts';
import {Whole,Joined} from './source/src/draw/whole.ts';
const state=window.preview={stage:'start',errors:[],returns:[]};
window.addEventListener('unhandledrejection', e=>state.errors.push(String(e.reason?.stack??e.reason)));
const assert=(yes,why)=>{if(!yes)throw Error(why)};
 // Matched native source simulation frame: existing source water shader uses Three.js TSL
 // global time uniform. Hold the same actual source time=0 across all modes, no source water edits.
 time.value=0;time.onRenderUpdate(()=>0);
 state.sourceSimulationClock='Three.js original global TSL time fixed to 0s for all native states; source water shader unchanged';
const b64=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const q=new URLSearchParams(location.search),name=q.get('lens')??'golden-tea-hill-context',w=+(q.get('w')??1280),h=+(q.get('h')??800);
const scale=+(q.get('fixedScale')??2);assert(scale===1||scale===2,'fixed single-sample scale');
const linearRead=q.get('linear')==='1',lightMode='source-day',sourceDay=true,sourcePostprocess=true,matched=true,sourceTier=q.get('tier')==='desktop'?'desktop':'phone';
const fetchGz=async path=>await fetch(path).then(r=>{if(!r.ok)throw Error('data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
const data=await fetchGz('./'+name+'.json.gz');
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
try{
 state.stage='renderer init';await renderer.init();assert(renderer.backend.isWebGPUBackend,'actual WebGPU required');
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(data.camera.fov,data.viewOffset.virtualWidth/data.viewOffset.virtualHeight,data.camera.near??.1,2400);camera.position.fromArray(data.camera.eye);camera.lookAt(new THREE.Vector3(...data.camera.target));camera.setViewOffset(data.viewOffset.virtualWidth*scale,data.viewOffset.virtualHeight*scale,data.viewOffset.x*scale,data.viewOffset.y*scale,data.viewOffset.width*scale,data.viewOffset.height*scale);assert(w===data.viewOffset.width*scale&&h===data.viewOffset.height*scale,'exact native sample dimensions');camera.updateMatrixWorld();
 let material,draw,day,lit,water,waterStock,waterAudit;const clarityAmount=uniform(0);
 if(sourceDay){
  state.stage='exact-packed-source-Day-load';
  const [{Day,outsideOf},{TIERS},{roofPicture},{Pools},{waterSheet},light,env,camReceipts]=await Promise.all([import('./source/pages/city/day.ts'),import('./source/src/render/tier.ts'),import('./source/src/look/light/kowloon/roofs.ts'),import('./source/src/zone/city/pools.ts'),import('./source/src/page/water.ts'),fetchGz('./exact-source-light.json.gz'),fetchGz('./source-light-environment.json.gz'),fetch('./current-cameras.json').then(r=>r.json())]);
  light.cells=b64(light.cells,Uint8Array);
  day=new Day(light);
  day.now=q.get('hour')==='noon'?'noon':'evening';state.sourceHour=day.now;
  lit=day.shines;material=cityWalls(data.palette,lit);if(env.lamps.length)day.pools=new Pools([{lamps:env.lamps}]);state.sourceRoofAtlas='loading';const roofs=await roofPicture().catch(e=>{state.roofAtlasError=String(e);return undefined;});state.sourceRoofAtlas=roofs?.isCompressedTexture?'exact compressed public source atlas':'original source fallback no atlas';
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  const look=day.look(material,roofs)(renderer,scene,camera,TIERS[sourceTier]);
  const hero=data.camera.hero??camReceipts.rows.find(x=>x.id.replaceAll('/','-')===name.replace('-context',''))?.hero;assert(hero,'source hero/mark camera');look.light(hero);water=waterSheet(env.waters);waterStock=water.material;scene.add(water);state.sourceWater=env.waters.length;state.sourceStairLamps=env.lamps.length;state.sourceTier=sourceTier;if(sourcePostprocess){draw=()=>{if(matched&&day.dark)day.dark.tone.time.value=0;day.dark?.tick(matched?0:1/60);look.draw()};}else{renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;day.outside.value=outsideOf(data.camera.eye,light);draw=()=>renderer.render(scene,camera);}
  state.lightingProfile='Exact public release packed light cells, original Day.look source ambient/sun/fog/horizon/background, '+(sourcePostprocess?'original source Dark postprocess':'direct controlled ACES display instead of source Dark postprocess')+', original hour setting. Original source water and stair lamps included; source roof atlas when supported. No live district dressing/characters, no-near source material; not gameplay.';
 }
 // Source FAR and unchanged near-base context are independent Whole buffers; candidate applied solely
 // to original far native subset. The source near real district replacement is not captured here.
 const split=[['far',data.rows.filter(r=>!r.near)],['near-base',data.rows.filter(r=>r.near)]];
 const wholes=split.filter(([,rows])=>rows.length).map(([tier,rows])=>{
   const whole=new Whole(material,new Map(rows.map(r=>[r.id,r.stockRoom])),'Exact current stock native '+tier);
   for(const row of rows){const x=row.stock;const g=toGeometry({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:x.paint?b64(x.paint,Uint8Array):undefined,idx:b64(x.idx,Uint32Array),at:x.at});whole.add(row.id,g,x.at);g.dispose();}
   scene.add(whole.mesh);assert(whole.mesh instanceof Joined,'real native source Joined required');return {tier,whole,rows};
 });
 const far=wholes.find(x=>x.tier==='far').whole,candidateMat=day.farClarity(material,clarityAmount),auditMat=day.farClarity(material,clarityAmount,true);
 // Separate near source material marked only in raw audit, not in any stock/candidate image.
 const nearAudit=material.clone(),nearCache=nearAudit.customProgramCacheKey.bind(nearAudit),nearFog=nearAudit.setupFog.bind(nearAudit);
 nearAudit.customProgramCacheKey=()=>nearCache()+':source-near-base-audit-v1';
 nearAudit.setupFog=(builder,node)=>builder.fogNode?(output.assign(node),vec4(0,512,1024,node.a)):nearFog(builder,node);
 // Native water shader is unchanged in all stock/candidate modes. Audit-only clone writes alpha=0
 // to identify exact visible source water MSAA samples on actual source scene-pass without guessing pixels.
 waterAudit=waterStock.clone();const waterCache=waterAudit.customProgramCacheKey.bind(waterAudit),waterFog=waterAudit.setupFog.bind(waterAudit);
 waterAudit.customProgramCacheKey=()=>waterCache()+':source-water-native-audit-v1';
 waterAudit.setupFog=(builder,node)=>builder.fogNode?(output.assign(node),vec4(0,256,1024,0)):waterFog(builder,node);


 state.cellsByTier=Object.fromEntries(wholes.map(({tier,rows})=>[tier,{cells:rows.length,triangles:rows.reduce((s,r)=>s+r.triangles,0)}]));
 const device=renderer.backend.device,queue=device.queue;const info=device.adapterInfo;state.adapterInfo=info?Object.fromEntries(['vendor','architecture','device','description','backend','isFallbackAdapter'].map(k=>[k,info[k]])):null;state.pipelineSamples=[];for(const key of ['createRenderPipeline','createRenderPipelineAsync']){const old=device[key];device[key]=function(desc){state.pipelineSamples.push(desc.multisample?.count??1);return Reflect.apply(old,this,[desc]);};}assert(renderer.samples===0,'hardware MSAA disabled in comparison');
 const attribs=wholes.flatMap(({tier,whole})=>Object.entries({index:whole.mesh.geometry.index,...whole.mesh.geometry.attributes}).map(([k,v])=>[tier+'.'+k,v]));
 const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
 const readGpu=async()=>{let r={};for(const [name,a] of attribs){const src=renderer.backend.get(a).buffer;assert(src&&src.usage&GPUBufferUsage.COPY_SRC,'real GPU bytes required '+name);const dst=device.createBuffer({size:src.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});const enc=device.createCommandEncoder();enc.copyBufferToBuffer(src,0,dst,0,src.size);queue.submit([enc.finish()]);await dst.mapAsync(GPUMapMode.READ);r[name]={bytes:src.size,sha256:await digest(dst.getMappedRange())};dst.unmap();dst.destroy();}return r;};
 const render=async()=>{draw();await queue.onSubmittedWorkDone();assert(time.value===0,'source global simulation time not held');for(let i=0;i<2;i++)await Promise.race([new Promise(r=>requestAnimationFrame(()=>r())),new Promise(r=>setTimeout(r,50))]);};
 state.geometryCells=data.rows.length;state.geometryTriangles=data.rows.reduce((a,x)=>a+x.triangles,0);state.camera=data.camera;state.pin=data.nativeInfo.source;state.light=lightMode;state.sourcePostprocess=sourcePostprocess;state.stage='prewarm-original-source';
 state.stage='prewarm-opt-in-clarity-amount-zero';far.mesh.material=candidateMat;clarityAmount.value=0;await render();far.mesh.material=material;
 await render();state.firstNativeFrameCompleted=true;state.stage='proof-after-first-native-frame';if(matched&&sourcePostprocess&&day?.dark){day.dark.hold(1);state.filmControl='stock exposure held via source Dark.hold(1), fixed source grain phase, fixed camera. Desktop source temporal accumulation/phone source FXAA remain live; not strict pixel mask proof.';}
 const initial=await readGpu();state.gpuInitial=initial;state.cpuInitial={};for(const [name,a] of attribs){const buf=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);state.cpuInitial[name]={bytes:buf.byteLength,sha256:await digest(buf)};}assert(JSON.stringify(initial)===JSON.stringify(state.cpuInitial),'initial actual GPU and CPU buffers do not match');
 state.retired=wholes.every(({whole})=>whole.tick(renderer));assert(state.retired,'native arrays retire');assert(attribs.every(([,a])=>a.array.byteLength===0),'CPU arrays retired');
 state.stage='source-stock-ready';
 window.previewFrame=async mode=>{
   assert(['stock','clarity-noop','clarity-a','clarity-b','clarity-audit'].includes(mode),'valid source mode');
   far.mesh.material=mode==='stock'?material:mode==='clarity-audit'?auditMat:candidateMat;clarityAmount.value=mode==='clarity-a'?.24:mode==='clarity-b'||mode==='clarity-audit'?.46:0;
   for(const o of wholes.filter(x=>x.tier==='near-base'))o.whole.mesh.material=mode==='clarity-audit'?nearAudit:material;
   water.material=mode==='clarity-audit'?waterAudit:waterStock;
   const nearStock=wholes.filter(x=>x.tier==='near-base').every(x=>x.whole.mesh.material===material);
   assert(mode==='clarity-audit'||nearStock,'near source material changed');assert(mode==='clarity-audit'||water.material===waterStock,'water source material changed');
   await render();
   const actual=await readGpu();assert(JSON.stringify(actual)===JSON.stringify(initial),'stock GPU byte mutation');
   let linear;
   if(linearRead){
     const target=day.dark.scenePass.renderTarget,tex=target.texture;assert(target?.width===w&&target.height===h&&tex.type===THREE.HalfFloatType,'exact native Day RGBA16F scene-pass required');
     const raw=await renderer.readRenderTargetPixelsAsync(target,0,0,w,h),bytes=new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
     assert(bytes.byteLength===w*h*8,'native exact source scene-pass RGBA16F size');
     // Raw resolved source scene-pass for independent safety review, not postprocess screenshots.
     const chunks=[];for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
     linear={format:'native-source-Day-scene-pass-rgba16float-le',bytes:bytes.byteLength,sha256:await digest(bytes),width:w,height:h,samples:target.samples,rawBase64:btoa(chunks.join(''))};
   }
   const receipt={mode,actual,linear,draws:wholes.reduce((n,{whole})=>n+whole.mesh.draws,0),retired:wholes.every(({whole})=>whole.tick(renderer)),clarityAmount:clarityAmount.value,nearSourceMaterialUntouched:nearStock,waterSourceMaterialUntouched:water.material===waterStock,actualPipelineSamples:state.pipelineSamples};
   const short={...receipt,linear:linear?Object.fromEntries(Object.entries(linear).filter(([k])=>k!=='rawBase64')):undefined};state.returns.push(short);state.stage='ready';return receipt;
 };
 state.lens=name;state.pin=data.nativeInfo.source;state.geometryCells=data.rows.length;state.geometryTriangles=data.rows.reduce((a,x)=>a+x.triangles,0);state.camera=data.camera;state.backend='WebGPU';state.fixedScale=scale;state.outerRendererHardwareMSAA=false;state.sourcePostprocessSamplePolicy=sourcePostprocess?(sourceTier==='phone'?'source phone scenePass MSAA4 + FXAA':'source desktop temporal AA/ambient occlusion'):'single sample direct native';state.displayVirtualHeight=data.viewOffset.virtualHeight;state.nativeRenderWidth=w;state.nativeRenderHeight=h;state.scope='Actual source Day original native cell/Whole diagnostic, optional FAR material only. Near base geometry original and separately held; not full gameplay.';state.clarity={strictlyFarMaterial:true,threshold:130,fullDistance:280,fadeDistance:[590,820],moderate:.24,strong:.46,emissiveProtected:true,geometryChanged:false};state.matched=matched;state.light=lightMode;state.exactSourceLight=sourceDay;state.sourcePostprocess=sourcePostprocess;
 await window.previewFrame('stock');
}catch(e){state.errors.push(String(e?.stack??e));state.stage='failed';}
