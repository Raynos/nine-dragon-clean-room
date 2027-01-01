import * as THREE from 'three/webgpu';import {float,uniform} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';
import {toGeometry} from './source/src/page/draw.ts';
import {Whole,Joined} from './source/src/draw/whole.ts';
const state=window.preview={stage:'start',errors:[],returns:[]};
window.addEventListener('unhandledrejection', e=>state.errors.push(String(e.reason?.stack??e.reason)));
const assert=(yes,why)=>{if(!yes)throw Error(why)};
const b64=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const q=new URLSearchParams(location.search),name=q.get('lens')??'golden-square-from-above',w=+(q.get('w')??960),h=+(q.get('h')??600);
const scale=+(q.get('fixedScale')??2);assert(scale===1||scale===2,'fixed single-sample scale');
const data=await fetch('./'+name+'.json.gz').then(r=>{if(!r.ok)throw Error('data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
try{
 state.stage='renderer init';await renderer.init();assert(renderer.backend.isWebGPUBackend,'actual WebGPU required');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x758b9b);scene.add(new THREE.HemisphereLight(0xd6e6ff,0x5c4835,2.3));const sun=new THREE.DirectionalLight(0xffedce,3.1);sun.position.set(-80,350,120);scene.add(sun);
 const camera=new THREE.PerspectiveCamera(data.camera.fov,data.viewOffset.virtualWidth/data.viewOffset.virtualHeight,data.camera.near??.1,2400);camera.position.fromArray(data.camera.eye);if(data.camera.quat)camera.quaternion.fromArray(data.camera.quat);else camera.lookAt(new THREE.Vector3(...data.camera.target));camera.setViewOffset(data.viewOffset.virtualWidth*scale,data.viewOffset.virtualHeight*scale,data.viewOffset.x*scale,data.viewOffset.y*scale,data.viewOffset.width*scale,data.viewOffset.height*scale);assert(w===data.viewOffset.width*scale&&h===data.viewOffset.height*scale,'exact true native fixed subpixel projection dimensions');camera.updateMatrixWorld();
 const amount=uniform(0),style=uniform(0),pixelCone=uniform(2*Math.tan(data.camera.fov*Math.PI/360)/data.viewOffset.virtualHeight),stock=cityWalls(data.palette,float(.55)),retained=cityWalls(data.palette,float(.55),undefined,true,amount,style,false,pixelCone),audit=cityWalls(data.palette,float(.55),undefined,true,amount,style,true,pixelCone);
 const targetRows=data.rows.filter(r=>r.target), stockRows=data.rows.filter(r=>!r.target);const whole=new Whole(retained,new Map(targetRows.map(r=>[r.id,r.stockRoom])),'exact original scoped retaining LAND cells'),context=new Whole(stock,new Map(stockRows.map(r=>[r.id,r.stockRoom])),'all untouched original stock context cells');
 for(const row of data.rows){const x=row.stock;const g=toGeometry({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:x.paint?b64(x.paint,Uint8Array):undefined,idx:b64(x.idx,Uint32Array),at:x.at});g.setAttribute('retainingLand',new THREE.BufferAttribute(row.mask?b64(row.mask,Float32Array):new Float32Array(g.attributes.position.count),1));(row.target?whole:context).add(row.id,g,x.at);g.dispose();}
 context.mesh.renderOrder=0;whole.mesh.renderOrder=1;scene.add(context.mesh,whole.mesh);assert(whole.mesh instanceof Joined&&context.mesh instanceof Joined,'real current Joined required');
 const device=renderer.backend.device,queue=device.queue;state.pipelineSamples=[];for(const key of ['createRenderPipeline','createRenderPipelineAsync']){const old=device[key];device[key]=function(desc){state.pipelineSamples.push(desc.multisample?.count??1);return Reflect.apply(old,this,[desc]);};}assert(renderer.samples===0,'hardware MSAA must be disabled (actual WebGPU single sample)');
 const attrs=g=>Object.entries({index:g.index,...g.attributes});
 const attribs=[...attrs(whole.mesh.geometry).map(([n,a])=>['original-target/'+n,a]),...attrs(context.mesh.geometry).map(([n,a])=>['original-context/'+n,a])];
 const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
 const readGpu=async()=>{let r={};for(const [name,a] of attribs){const src=renderer.backend.get(a).buffer;assert(src&&src.usage&GPUBufferUsage.COPY_SRC,'real GPU bytes required '+name);const dst=device.createBuffer({size:src.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});const enc=device.createCommandEncoder();enc.copyBufferToBuffer(src,0,dst,0,src.size);queue.submit([enc.finish()]);await dst.mapAsync(GPUMapMode.READ);r[name]={bytes:src.size,sha256:await digest(dst.getMappedRange())};dst.unmap();dst.destroy();}return r;};
 const render=async()=>{renderer.render(scene,camera);await queue.onSubmittedWorkDone();for(let i=0;i<2;i++)await Promise.race([new Promise(r=>requestAnimationFrame(()=>r())),new Promise(r=>setTimeout(r,50))]);};
 // Same actual canvas render's already-existing ACES intermediary, not a second render or posthoc image.
 // Current pinned Three Renderer uses half-float RGBA render target before output tone mapping. Assert exact pipeline.
 const frameRefs=new Map();
 // Fixed CPU display resolve from *same actual render* RGBA16F source buffer.
 // This never changes source render, geometry, or raw screenshot; separate diagnostic display only.
 const half=(u)=>{const s=(u&0x8000)?-1:1,e=(u>>10)&31,m=u&1023;if(e===31)return m?NaN:s*Infinity;return s*(e===0?Math.pow(2,-14)*(m/1024):Math.pow(2,e-15)*(1+m/1024));};
 const clamp01=v=>Math.max(0,Math.min(1,v));
 const srgb=v=>Math.round(clamp01(v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055)*255);
 const fit=v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);
 const displayResolve=(word)=>{
   const dw=w/scale,dh=h/scale,linear=new Float32Array(dw*dh*4),rgb=new Uint8Array(dw*dh*3);
   const n=scale*scale;
   for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
     const i=(y*dw+x)*4, acc=[0,0,0,0];
     for(let sy=0;sy<scale;sy++)for(let sx=0;sx<scale;sx++){const k=((y*scale+sy)*w+x*scale+sx)*4;for(let j=0;j<4;j++){const v=half(word[k+j]);assert(Number.isFinite(v),'nonfinite actual RGBA16F source pixel');acc[j]+=v;}}
     for(let j=0;j<4;j++)linear[i+j]=Math.fround(acc[j]/n);
     const r=linear[i]*(1.05/.6),g=linear[i+1]*(1.05/.6),b=linear[i+2]*(1.05/.6);
     const rr=fit(.59719*r+.35458*g+.04823*b),gg=fit(.07600*r+.90834*g+.01566*b),bb=fit(.02840*r+.13383*g+.83777*b);
     rgb[(i/4)*3]=srgb(clamp01(1.60475*rr-.53108*gg-.07367*bb));
     rgb[(i/4)*3+1]=srgb(clamp01(-.10208*rr+1.10813*gg-.00605*bb));
     rgb[(i/4)*3+2]=srgb(clamp01(-.00327*rr-.07276*gg+1.07602*bb));
   }
   return {dw,dh,linear,rgb};
 };
 const toB64=bytes=>{let text='';for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(text);};

 const readLinear=async mode=>{
   const target=renderer._getFrameBufferTarget();assert(target?.isPostProcessingRenderTarget&&target.samples===0&&target.width===w&&target.height===h,'same actual native ACES framebuffer target unavailable');
   const raw=await renderer.readRenderTargetPixelsAsync(target,0,0,w,h);
   const gpuTex=renderer.backend.get(target.texture).texture;
   assert(raw.byteLength===w*h*8&&gpuTex.format==='rgba16float','unexpected native pre-tonemap readback format');
   const bytes=new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength),word=new Uint16Array(raw.buffer,raw.byteOffset,raw.byteLength/2);
   const prior=frameRefs.get(mode),comparison={};
   if(prior){let changed=0,components=0;for(let i=0;i<word.length;i+=4){let hit=false;for(let j=0;j<4;j++)if(word[i+j]!==prior[i+j]){hit=true;components++;}if(hit)changed++;}Object.assign(comparison,{sameModeFirstChangedPixels:changed,sameModeFirstChangedComponents:components});}
   else frameRefs.set(mode,new Uint16Array(word));
   const resolved=displayResolve(word);const displayLinearBytes=new Uint8Array(resolved.linear.buffer);
   return {format:gpuTex.format,bytes:raw.byteLength,sha256:await digest(bytes),...comparison,
     resolve:{scale,displayWidth:resolved.dw,displayHeight:resolved.dh,algorithm:'fixed row-major equal-weight linear 2x2 (or identity scale1), float32 mean; CPU ACES fit and sRGB display only',linearSha256:await digest(displayLinearBytes),rgbSha256:await digest(resolved.rgb),rgbBase64:toB64(resolved.rgb)}};

 };
 state.stage='prewarm original source and retaining source single-sample';await render();context.mesh.material=audit;await render();context.mesh.material=stock;whole.mesh.material=stock;await render();
 const initial=await readGpu();state.gpuInitial=initial;state.cpuInitial={};for(const [name,a] of attribs){const buf=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);state.cpuInitial[name]={bytes:buf.byteLength,sha256:await digest(buf)};}assert(JSON.stringify(initial)===JSON.stringify(state.cpuInitial),'initial actual GPU and CPU buffers do not match');assert(state.pipelineSamples.length>0&&state.pipelineSamples.every(x=>x===1),'actual GPU single-sample pipelines required');
 state.retired=whole.tick(renderer)&&context.tick(renderer);assert(state.retired,'both native arrays retire');
 assert(attribs.every(([,a])=>a.array.byteLength===0),'CPU arrays retired');
 window.previewFrame=async mode=>{assert(['stock','retaining-noop','retaining-a','retaining-b','guard'].includes(mode),'mode');whole.mesh.material=mode==='stock'?stock:mode==='guard'?audit:retained;context.mesh.material=mode==='guard'?audit:stock;amount.value=['retaining-a','retaining-b'].includes(mode)?1:0;style.value=mode==='retaining-b'?1:0;await render();let linear;try{linear=await readLinear(mode)}catch(error){linear={unsupported:String(error?.stack??error),available:false};state.linearIssue=linear.unsupported;}const actual=await readGpu();assert(JSON.stringify(actual)===JSON.stringify(initial),'shader-only GPU byte mutation');const receipt={mode,linear,actual,targetDraws:whole.mesh.draws,retired:whole.tick(renderer)&&context.tick(renderer)};state.returns.push({...receipt,linear:linear?.resolve?{...linear,resolve:{...linear.resolve,rgbBase64:undefined}}:linear});state.stage='ready';return receipt;};
 state.lens=name;state.pin=data.nativeInfo.source;state.admitted=data.admitted.length;state.targetCells=data.rows.filter(x=>x.target).length;state.contextCells=data.rows.filter(x=>!x.target).length;state.camera=data.camera;state.backend='WebGPU';state.fixedScale=scale;state.hardwareMSAA=false;state.displayVirtualHeight=data.viewOffset.virtualHeight;state.nativeRenderWidth=w;state.nativeRenderHeight=h;state.sampleLayout='fixed center of each single-sample actual high-res pixel; 2x2 equal coverage grid per display pixel when scale=2';
 await window.previewFrame('stock');
}catch(e){state.errors.push(String(e?.stack??e));state.stage='failed';}
