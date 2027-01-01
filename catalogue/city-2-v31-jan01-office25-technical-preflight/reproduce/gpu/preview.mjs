import * as THREE from 'three/webgpu';
import {float,uniform} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';
import {toGeometry} from './source/src/page/draw.ts';
import {Whole,Joined} from './source/src/draw/whole.ts';
const state=window.preview={stage:'start',errors:[],returns:[]};
window.addEventListener('unhandledrejection',e=>state.errors.push(String(e.reason?.stack??e.reason)));
const assert=(yes,why)=>{if(!yes)throw Error(why)};
const b64=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),params=new URLSearchParams(location.search),lens=params.get('lens')??'zone-golden-carp',w=+(params.get('w')??1280),h=+(params.get('h')??800);
const data=await fetch('./'+lens+'.json.gz').then(r=>{if(!r.ok)throw Error('source data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
try {
 state.stage='renderer-init';await renderer.init();assert(renderer.backend.isWebGPUBackend,'actual WebGPU required');assert(renderer.samples===0,'single sample only');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x758b9b);scene.add(new THREE.HemisphereLight(0xd6e6ff,0x5c4835,2.3));const sun=new THREE.DirectionalLight(0xffedce,3.1);sun.position.set(-80,350,120);scene.add(sun);
 const camera=new THREE.PerspectiveCamera(data.camera.fov,w/h,data.camera.near??.1,2400);camera.position.fromArray(data.camera.eye);camera.lookAt(new THREE.Vector3(...data.camera.target));camera.updateMatrixWorld();
 const amount=uniform(0),audit=uniform(0),pixelCone=uniform(2*Math.tan(data.camera.fov*Math.PI/360)/h),stock=cityWalls(data.palette,float(.55)),ward=cityWalls(data.palette,float(.55),undefined,{style:2,amount,pixelCone,audit});
 const whole=new Whole(stock,new Map(data.rows.map(r=>[r.id,r.stockRoom])),'original source native stock context with optional office face tag');
 for(const r of data.rows){const x=r.stock;const g=toGeometry({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:x.paint?b64(x.paint,Uint8Array):undefined,idx:b64(x.idx,Uint32Array),at:x.at});g.setAttribute('officeFace',new THREE.BufferAttribute(b64(r.tags,Float32Array),1));whole.add(r.id,g,x.at);g.dispose();}
 scene.add(whole.mesh);assert(whole.mesh instanceof Joined,'actual native Whole / Joined');
 const dev=renderer.backend.device,q=dev.queue,digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
 const attrs=Object.entries({index:whole.mesh.geometry.index,...whole.mesh.geometry.attributes});
 const readGpu=async()=>{const r={};for(const [name,a] of attrs){const src=renderer.backend.get(a).buffer;assert(src&&src.usage&GPUBufferUsage.COPY_SRC,'GPU source readback '+name);const dst=dev.createBuffer({size:src.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});const enc=dev.createCommandEncoder();enc.copyBufferToBuffer(src,0,dst,0,src.size);q.submit([enc.finish()]);await dst.mapAsync(GPUMapMode.READ);r[name]={bytes:src.size,sha256:await digest(dst.getMappedRange())};dst.unmap();dst.destroy();}return r;};
 const render=async()=>{renderer.render(scene,camera);await q.onSubmittedWorkDone();for(let i=0;i<2;i++)await Promise.race([new Promise(r=>requestAnimationFrame(()=>r())),new Promise(r=>setTimeout(r,50))]);};
 const preTone=async()=>{const target=renderer._getFrameBufferTarget();assert(target?.isPostProcessingRenderTarget&&target.samples===0&&target.width===w&&target.height===h,'actual source same-render tone target');const raw=await renderer.readRenderTargetPixelsAsync(target,0,0,w,h);assert(raw.byteLength===w*h*8,'RGBA16F buffer size');return{format:renderer.backend.get(target.texture).texture.format,bytes:raw.byteLength,sha256:await digest(new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength))};};
 state.stage='prewarm-candidate';whole.mesh.material=ward;await render();
 state.stage='prewarm-stock';whole.mesh.material=stock;await render();const initial=await readGpu();state.gpuInitial=initial;const cpu={};for(const [name,a] of attrs){const b=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);cpu[name]={bytes:b.length,sha256:await digest(b)};}assert(JSON.stringify(initial)===JSON.stringify(cpu),'actual original native GPU bytes exact');state.cpuInitial=cpu;
 const retired=whole.tick(renderer);assert(retired&&attrs.every(([,a])=>a.array.byteLength===0),'actual native Whole retirement');
 window.previewFrame=async mode=>{assert(['stock','analytic-noop','analytic','audit'].includes(mode),'valid mode');whole.mesh.material=mode==='stock'?stock:ward;amount.value=(mode==='analytic'||mode==='audit')?1:0;audit.value=mode==='audit'?1:0;await render();const actual=await readGpu();assert(JSON.stringify(actual)===JSON.stringify(initial),'zero native geometry or office face tag mutation');const linear=await preTone();const got={mode,linear,actual,draws:whole.mesh.draws,retired:whole.tick(renderer)};state.returns.push(got);state.stage='ready';return got;};
 state.backend='WebGPU';state.pin=data.nativeInfo.source;state.lens=lens;state.admitted=data.admitted;state.contextCells=data.rows.length;state.camera=data.camera;state.native=[w,h];state.samples=renderer.samples;state.scope='Exact current original native source office cityWalls Whole/Joined, unchanged geometry, simplified directional lighting, no gameplay';await window.previewFrame('stock');
} catch(e){state.errors.push(String(e?.stack??e));state.stage='failed'}
