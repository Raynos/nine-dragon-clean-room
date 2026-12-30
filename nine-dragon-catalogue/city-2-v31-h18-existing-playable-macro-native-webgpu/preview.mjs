import * as THREE from 'three/webgpu';import {float,uniform} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';
import {toGeometry} from './source/src/page/draw.ts';
import {Whole,Joined} from './source/src/draw/whole.ts';
const state=window.preview={stage:'start',errors:[],returns:[]};
window.addEventListener('unhandledrejection', e=>state.errors.push(String(e.reason?.stack??e.reason)));
const assert=(yes,why)=>{if(!yes)throw Error(why)};
const b64=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const q=new URLSearchParams(location.search),name=q.get('lens')??'zone-mask-yard',w=+(q.get('w')??960),h=+(q.get('h')??600);
const data=await fetch('./'+name+'.json.gz').then(r=>{if(!r.ok)throw Error('data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
const renderer=new THREE.WebGPURenderer({antialias:true});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
try{
 state.stage='renderer init';await renderer.init();assert(renderer.backend.isWebGPUBackend,'actual WebGPU required');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x758b9b);scene.add(new THREE.HemisphereLight(0xd6e6ff,0x5c4835,2.3));const sun=new THREE.DirectionalLight(0xffedce,3.1);sun.position.set(-80,350,120);scene.add(sun);
 const camera=new THREE.PerspectiveCamera(data.camera.fov,w/h,.1,2400);camera.position.fromArray(data.camera.eye);camera.lookAt(new THREE.Vector3(...data.camera.target));camera.updateMatrixWorld();
 const amount=uniform(0),stock=cityWalls(data.palette,float(.55)),macro=cityWalls(data.palette,float(.55),undefined,true,amount);
 const whole=new Whole(macro,new Map(data.rows.map(r=>[r.id,r.stockRoom])),'H18 exact source FAR material bank');
 for(const row of data.rows){const x=row.stock;const g=toGeometry({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:b64(x.paint,Uint8Array),idx:b64(x.idx,Uint32Array),at:x.at});g.setAttribute('macroFamily',new THREE.BufferAttribute(b64(row.mask,Float32Array),1));whole.add(row.id,g,x.at);g.dispose();}
 scene.add(whole.mesh);assert(whole.mesh instanceof Joined,'real Joined required');
 const device=renderer.backend.device,queue=device.queue;state.pipelineSamples=[];for(const key of ['createRenderPipeline','createRenderPipelineAsync']){const old=device[key];device[key]=function(desc){state.pipelineSamples.push(desc.multisample?.count??1);return Reflect.apply(old,this,[desc]);};}assert(renderer.samples===4,'4x MSAA expected');
 const attribs=Object.entries({index:whole.mesh.geometry.index,...whole.mesh.geometry.attributes});
 const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
 const readGpu=async()=>{let r={};for(const [name,a] of attribs){const src=renderer.backend.get(a).buffer;assert(src&&src.usage&GPUBufferUsage.COPY_SRC,'real GPU bytes required '+name);const dst=device.createBuffer({size:src.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});const enc=device.createCommandEncoder();enc.copyBufferToBuffer(src,0,dst,0,src.size);queue.submit([enc.finish()]);await dst.mapAsync(GPUMapMode.READ);r[name]={bytes:src.size,sha256:await digest(dst.getMappedRange())};dst.unmap();dst.destroy();}return r;};
 const render=async()=>{renderer.render(scene,camera);await queue.onSubmittedWorkDone();};
 state.stage='prewarm mask';await render();
 const initial=await readGpu();state.gpuInitial=initial;state.cpuInitial={};for(const [name,a] of attribs){const buf=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);state.cpuInitial[name]={bytes:buf.byteLength,sha256:await digest(buf)};}assert(JSON.stringify(initial)===JSON.stringify(state.cpuInitial),'initial actual GPU and CPU buffers do not match');assert(state.pipelineSamples.includes(4),'actual 4x MSAA pipeline required');
 state.retired=whole.tick(renderer);assert(state.retired,'native arrays retire');
 assert(attribs.every(([,a])=>a.array.byteLength===0),'CPU arrays retired');
 window.previewFrame=async mode=>{assert(['stock','noop','candidate'].includes(mode),'mode');whole.mesh.material=mode==='stock'?stock:macro;amount.value=mode==='candidate'?1:0;await render();const actual=await readGpu();assert(JSON.stringify(actual)===JSON.stringify(initial),'shader-only GPU byte mutation');const receipt={mode,actual,draws:whole.mesh.draws,retired:whole.tick(renderer)};state.returns.push(receipt);state.stage='ready';return receipt;};
 state.lens=name;state.pin=data.nativeInfo.source;state.admitted=data.admitted.length;state.camera=data.camera;state.backend='WebGPU';
 await window.previewFrame('stock');
}catch(e){state.errors.push(String(e?.stack??e));state.stage='failed';}
