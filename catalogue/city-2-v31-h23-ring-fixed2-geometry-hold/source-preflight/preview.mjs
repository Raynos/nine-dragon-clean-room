import * as THREE from 'three/webgpu';
import {float} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';
import {toGeometry} from './source/src/page/draw.ts';
import {Whole,Joined,moves} from './source/src/draw/whole.ts';
import {GIVEN} from './source/src/draw/uploaded.ts';
import {fixedResolve} from './fixed-resolve-source.mjs';
const state=window.preview={stage:'start',errors:[],returns:[]};const status=document.getElementById('status');
const stage=x=>{state.stage=x;status.textContent=x};
window.addEventListener('unhandledrejection',e=>state.errors.push(String(e.reason?.stack??e.reason)));
const asrt=(yes,why)=>{if(!yes)throw Error(why)};
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
const diff=(a,b)=>{asrt(a.length===b.length,'GPU byte length mismatch');let n=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])n++;return n;};
const b64=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const toB64=b=>{let t='';for(let i=0;i<b.length;i+=16384)t+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(t);};
const read=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);return new Uint8Array(await r.arrayBuffer());};
const ungzip=async raw=>new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const gzip=async raw=>new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const q=new URLSearchParams(location.search),w=+(q.get('w')??1120),h=+(q.get('h')??700),scale=+(q.get('fixedScale')??2);asrt(scale===1||scale===2,'fixed scale');
const cfg=JSON.parse(new TextDecoder().decode(await read('./fixed-config.json')));asrt(cfg.scale===scale&&cfg.rawSize[0]===w&&cfg.rawSize[1]===h,'fixed config dimensions mismatch');
const dataBytes=await ungzip(await read('./whole-preview-data.json.gz'));asrt(await digest(dataBytes)===cfg.inputRawSourceSHA256,'frozen H22 raw source bytes changed');
const data=JSON.parse(new TextDecoder().decode(dataBytes));asrt(data.nativeInfo.source===cfg.sourcePin&&data.accepted===cfg.selectedOwnerCount,'frozen source pin or owner count mismatch');
const rawFixtureMask=await ungzip(await read('./fixture-mask.raw.gz')),derivedFixtureMask=await ungzip(await read('./derived-fixture-mask.raw.gz'));
asrt(rawFixtureMask.length===w*h&&derivedFixtureMask.length===(w/scale)*(h/scale),'fixture mask dimensions mismatch');
asrt(await digest(rawFixtureMask)===cfg.rawFixtureMaskSHA256&&await digest(derivedFixtureMask)===cfg.derivedFixtureMaskSHA256,'fixed fixture interior mask bytes mismatch');
const maskCount=rawFixtureMask.reduce((a,b)=>a+b,0),derivedCount=derivedFixtureMask.reduce((a,b)=>a+b,0);asrt(maskCount===cfg.rawFixtureInteriorPixels&&derivedCount===cfg.derivedFixtureInteriorPixels,'fixed fixture interior count mismatch');
const allRows=data.rows,target=data.rows.filter(r=>r.phaseBank),context=data.rows.filter(r=>!r.phaseBank);asrt(target.length&&context.length&&new Set(allRows.map(r=>r.id)).size===allRows.length,'disjoint native source banks');
const mesh=x=>({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:x.paint?b64(x.paint,Uint8Array):undefined,idx:b64(x.idx,Uint32Array),phase:x.phase?b64(x.phase,Float32Array):undefined,relief:x.relief?b64(x.relief,Float32Array):undefined,parentNormal:x.parentNormal?b64(x.parentNormal,Int8Array):undefined,reliefDepth:x.reliefDepth?b64(x.reliefDepth,Float32Array):undefined,at:x.at});
const geometry=m=>{const g=toGeometry(m);g.setAttribute('facadePhase',new THREE.BufferAttribute(m.phase,1));g.setAttribute('facadeReliefKind',new THREE.BufferAttribute(m.relief,1));g.setAttribute('facadeParentNormal',new THREE.BufferAttribute(m.parentNormal,4,true));g.setAttribute('facadeReliefDepth',new THREE.BufferAttribute(m.reliefDepth,1));return g;};
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
try{
 stage('initial actual source renderer');await renderer.init();asrt(renderer.backend.isWebGPUBackend&&renderer.samples===0,'actual WebGPU single sample');state.backend='WebGPU';
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x758b9b);scene.add(new THREE.HemisphereLight(0xd6e6ff,0x5c4835,2.3));const sun=new THREE.DirectionalLight(0xffedce,3.1);sun.position.set(-80,350,120);scene.add(sun);
 const cam=data.camera,off=cfg.viewOffset,camera=new THREE.PerspectiveCamera(cam.fov,off.virtualWidth/off.virtualHeight,cam.near??.1,2400);camera.position.fromArray(cam.eye);if(cam.up)camera.up.fromArray(cam.up);if(cam.quat)camera.quaternion.fromArray(cam.quat);else camera.lookAt(new THREE.Vector3(...cam.target));camera.setViewOffset(off.virtualWidth*scale,off.virtualHeight*scale,off.x*scale,off.y*scale,off.width*scale,off.height*scale);asrt(w===off.width*scale&&h===off.height*scale,'actual source fixed crop dimensions');camera.updateMatrixWorld();
 // Exact frozen H22 original/optional source cityWalls graph. Only new fixed sample and replay strategy.
 const original=cityWalls(data.palette,float(.55)),noDepth=cityWalls(data.palette,float(.55),undefined,true,true,true,.65),depth=cityWalls(data.palette,float(.55),undefined,true,true,true,.65,true);
 const whole=new Whole(original,new Map(target.map(x=>[x.id,x.capacity])),'H23 frozen ring phase source bank');
 const surrounding=new Whole(original,new Map(context.map(x=>[x.id,x.stockRoom])),'H23 unchanged original source context');
 for(const row of context){const m=mesh(row.stock),g=toGeometry(m);surrounding.add(row.id,g,m.at);g.dispose();}
 const add=(row,mode)=>{const m=mesh(row[mode]),g=geometry(m);whole.add(row.id,g,m.at);g.dispose();};
 for(const row of target)add(row,'stock');
 surrounding.mesh.renderOrder=0;whole.mesh.renderOrder=1;scene.add(surrounding.mesh,whole.mesh);
 asrt(whole.mesh instanceof Joined&&surrounding.mesh instanceof Joined&&whole.mesh.isBatchedMesh&&surrounding.mesh.isBatchedMesh,'native source Whole/Joined/Three BatchedMesh required');
 const device=renderer.backend.device,queue=device.queue;state.pipelineSamples=[];for(const name of ['createRenderPipeline','createRenderPipelineAsync']){const orig=device[name];device[name]=function(desc){state.pipelineSamples.push(desc.multisample?.count??1);return Reflect.apply(orig,this,[desc]);};}
 const attrs=g=>Object.entries({index:g.index,...g.attributes});
 const atr=[...attrs(whole.mesh.geometry).map(([n,a])=>['target/'+n,a]),...attrs(surrounding.mesh.geometry).map(([n,a])=>['context/'+n,a])];
 const readGpu=async()=>{const out={};for(const [name,a]of atr){
  const src=renderer.backend.get(a).buffer;asrt(src&&src.size%4===0&&(src.usage&GPUBufferUsage.COPY_SRC),'actual native GPU COPY_SRC required '+name);
  const dst=device.createBuffer({size:src.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});const enc=device.createCommandEncoder();enc.copyBufferToBuffer(src,0,dst,0,src.size);queue.submit([enc.finish()]);await dst.mapAsync(GPUMapMode.READ);out[name]=new Uint8Array(dst.getMappedRange()).slice();dst.unmap();dst.destroy();
 }return out;};
 let initial=null;
 const expectedGpu=mode=>{
  asrt(initial,'initial actual GPU bytes');const out=Object.fromEntries(Object.entries(initial).map(([n,a])=>[n,a.slice()])),ranges={};
  if(mode==='candidate')for(const [j,row]of target.entries())if(row.changed){
   const m=mesh(row.candidate),g=geometry(m);moves(g,m.at);const info=whole.mesh._geometryInfo[j];
   for(const [key,attr]of atr){
    if(!key.startsWith('target/'))continue;const name=key.slice(7);let from,off;
    if(name==='index'){const idx=new Uint32Array(info.reservedIndexCount).fill(info.vertexStart),ind=g.index.array;for(let k=0;k<ind.length;k++)idx[k]=ind[k]+info.vertexStart;from=idx;off=info.indexStart*4;}
    else{const a=g.attributes[name].array,pad=new a.constructor(info.reservedVertexCount*attr.itemSize);pad.set(a);from=pad;off=info.vertexStart*attr.itemSize*a.BYTES_PER_ELEMENT;}
    const b=bytes(from);asrt(off%4===0&&b.length%4===0&&off+b.length<=out[key].length,'actual native expected source slot range '+key);out[key].set(b,off);(ranges[key]??=[]).push([off,off+b.length]);
   }g.dispose();
  }return {out,ranges};
 };
 const verifyGpu=async(mode)=>{
  const actual=await readGpu(),expected=expectedGpu(mode),out=[];
  for(const [name,a]of Object.entries(actual)){
   const changed=diff(a,initial[name]),err=diff(a,expected.out[name]);asrt(err===0,'actual GPU disagrees with source independently packed expected array '+name);
   let outside=0;for(let i=0;i<a.length;i++)if(a[i]!==initial[name][i]&&!(expected.ranges[name]??[]).some(([l,h])=>i>=l&&i<h))outside++;
   asrt(outside===0,'actual GPU changed outside source reserved target range '+name);
   out.push({name,bytes:a.length,changedVsInitialGPU:changed,changedOutsideTargetRanges:outside,bytesDisagreeWithExpected:err,sha256:await digest(a),targetRanges:expected.ranges[name]??[]});
  }return out;
 };
 const render=async()=>{renderer.render(scene,camera);await queue.onSubmittedWorkDone();for(let i=0;i<2;i++)await Promise.race([new Promise(r=>requestAnimationFrame(()=>r())),new Promise(r=>setTimeout(r,50))]);};
 // Same actual ACES intermediary of this exact current native single-sample render.
 const refs=new Map();
 const selectMask=(arr,mask,bpp,count)=>{const out=new Uint8Array(count*bpp);let o=0;for(let i=0;i<mask.length;i++)if(mask[i]){out.set(arr.subarray(i*bpp,i*bpp+bpp),o);o+=bpp;}asrt(o===out.length,'fixture selection mismatch');return out;};
 const readLinear=async mode=>{
  const target=renderer._getFrameBufferTarget();asrt(target?.isPostProcessingRenderTarget&&target.samples===0&&target.width===w&&target.height===h,'same actual native ACES framebuffer target unavailable');
  const raw=await renderer.readRenderTargetPixelsAsync(target,0,0,w,h),gpuTex=renderer.backend.get(target.texture).texture;
  asrt(raw.byteLength===w*h*8&&gpuTex.format==='rgba16float','same actual native RGBA16F required');
  const b=bytes(raw),word=new Uint16Array(raw.buffer,raw.byteOffset,raw.byteLength/2),prior=refs.get(mode),comparison={};
  if(prior){let changed=0,components=0;for(let i=0;i<word.length;i+=4){let hit=false;for(let j=0;j<4;j++)if(word[i+j]!==prior[i+j]){hit=true;components++;}if(hit)changed++;}Object.assign(comparison,{sameModeFirstChangedPixels:changed,sameModeFirstChangedComponents:components});}
  else refs.set(mode,new Uint16Array(word));
  const r=fixedResolve(word,w,h,scale,asrt),display=bytes(r.linear);
  const rawFixtureBytes=selectMask(b,rawFixtureMask,8,maskCount),derivedFixtureLinear=selectMask(display,derivedFixtureMask,16,derivedCount),derivedFixtureRGB=selectMask(r.rgb,derivedFixtureMask,3,derivedCount);
  return {format:gpuTex.format,bytes:raw.byteLength,sha256:await digest(b),...comparison,
    rawGzipBase64:toB64(await gzip(b)),rawFixtureLinearSHA256:await digest(rawFixtureBytes),rawFixtureInteriorPixels:maskCount,
    resolve:{scale,displayWidth:r.dw,displayHeight:r.dh,algorithm:'fixed row-major equal-weight linear box, float32 mean; same H22 CPU ACES fit/sRGB display only',linearSha256:await digest(display),rgbSha256:await digest(r.rgb),rgbBase64:toB64(r.rgb),derivedFixtureLinearSHA256:await digest(derivedFixtureLinear),derivedFixtureRGBSHA256:await digest(derivedFixtureRGB),derivedFixtureInteriorPixels:derivedCount}};
 };
 stage('prewarm original source single-sample');whole.mesh.material=original;await render();
 stage('prewarm unchanged H22 optional phase parent no-depth graph');whole.mesh.material=noDepth;await render();
 stage('prewarm unchanged H22 optional phase parent depth graph');whole.mesh.material=depth;await render();
 stage('restore original material before initial actual GPU readback');whole.mesh.material=original;await render();
 initial=await readGpu();state.gpuInitialCPUComparison=[];
 for(const [name,a]of atr){const n=diff(initial[name],bytes(a.array));asrt(n===0,'initial GPU source bytes differ CPU '+name);state.gpuInitialCPUComparison.push({name,bytes:initial[name].length,disagree:n,sha256:await digest(initial[name])});}
 asrt(state.pipelineSamples.length>0&&state.pipelineSamples.every(v=>v===1),'actual pipeline must remain single sample');
 state.wholeRetired=whole.tick(renderer);state.contextRetired=surrounding.tick(renderer);asrt(state.wholeRetired&&state.contextRetired&&atr.every(([,a])=>a.array.byteLength===0),'both actual native source CPU arrays retire');
 state.pin=data.nativeInfo.source;state.lens=cfg.lens;state.accepted=data.accepted;state.tier=data.tier;state.originalSourceDataSHA256=cfg.inputRawSourceSHA256;state.fixedScale=scale;state.hardwareMSAA=false;state.nativeSize=[w,h];state.viewOffset=off;state.camera=cam;state.fixtureInteriorMaskSHA256=cfg.rawFixtureMaskSHA256;state.derivedFixtureInteriorMaskSHA256=cfg.derivedFixtureMaskSHA256;state.fixtureInteriorPixels=maskCount;state.derivedFixtureInteriorPixels=derivedCount;
 state.targetCells=target.map(r=>r.id);state.contextCells=context.map(r=>r.id);state.initialDraws=whole.mesh.draws;state.given=Array.from(GIVEN.entries());
 let last='stock';
 window.previewFrame=async mode=>{
  asrt(['original','optional-stock-no-depth','optional-stock-depth','candidate-no-depth','candidate-depth'].includes(mode),'mode');
  stage('render '+mode);const gm=mode.startsWith('candidate')?'candidate':'stock';
  whole.mesh.material=mode==='original'?original:mode.endsWith('no-depth')?noDepth:depth;
  if(gm!==last)for(const row of target)if(row.changed)add(row,gm);
  asrt(atr.every(([,a])=>a.array.byteLength===0),'native CPU arrays stay retired');await queue.onSubmittedWorkDone();await render();last=gm;
  const linear=await readLinear(mode),gpu=await verifyGpu(gm);asrt(state.pipelineSamples.every(x=>x===1),'unexpected hardware MSAA pipeline');
  const r={mode,geometryMode:gm,linear,gpu,wholeRetired:whole.tick(renderer),contextRetired:surrounding.tick(renderer),slotCounts:whole.mesh._geometryInfo.map((x,i)=>({cell:target[i].id,indexCount:x.indexCount,vertexCount:x.vertexCount,reservedIndexCount:x.reservedIndexCount,reservedVertexCount:x.reservedVertexCount}))};
  asrt(r.wholeRetired&&r.contextRetired&&r.slotCounts.every((x,i)=>x.indexCount===target[i][gm+'Triangles']*3),'native GPU source slot counts restore');
  state.returns.push({...r,linear:{...linear,rawGzipBase64:undefined,resolve:{...linear.resolve,rgbBase64:undefined}}});status.style.display='none';stage('ready');return r;
 };
 status.style.display='none';stage('ready');
}catch(e){state.errors.push(String(e?.stack??e));stage('failed');}
