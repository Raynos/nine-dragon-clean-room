import * as THREE from 'three/webgpu';import {float,uniform,attribute,abs,step,floor,select,vec3,normalWorldGeometry,positionWorld,cameraPosition} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';import {toGeometry} from './source/src/page/draw.ts';import {Whole,Joined} from './source/src/draw/whole.ts';
const state=window.preview={stage:'start',errors:[],returns:[]};window.addEventListener('unhandledrejection',e=>state.errors.push(String(e.reason?.stack??e.reason)));
const assert=(x,m)=>{if(!x)throw Error(m)}, b64=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const q=new URLSearchParams(location.search),name=q.get('lens')??'golden-spiral-down',w=+(q.get('w')??1280),h=+(q.get('h')??800),scale=+(q.get('fixedScale')??2);
const data=await fetch('./'+name+'.json.gz').then(r=>{if(!r.ok)throw Error('source data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
try{
 state.stage='renderer init';await renderer.init();assert(renderer.backend.isWebGPUBackend,'actual WebGPU');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x758b9b);
 scene.add(new THREE.HemisphereLight(0xd6e6ff,0x5c4835,2.3));const sun=new THREE.DirectionalLight(0xffedce,3.1);sun.position.set(-80,350,120);scene.add(sun);
 const camera=new THREE.PerspectiveCamera(data.camera.fov,data.viewOffset.virtualWidth/data.viewOffset.virtualHeight,data.camera.near??.1,2400);camera.position.fromArray(data.camera.eye);camera.lookAt(new THREE.Vector3(...data.camera.target));camera.setViewOffset(data.viewOffset.virtualWidth*scale,data.viewOffset.virtualHeight*scale,data.viewOffset.x*scale,data.viewOffset.y*scale,data.viewOffset.width*scale,data.viewOffset.height*scale);assert(w===data.viewOffset.width*scale&&h===data.viewOffset.height*scale,'exact original source projection');camera.updateMatrixWorld();
 const amount=uniform(0),pixelCone=uniform(2*Math.tan(data.camera.fov*Math.PI/360)/data.viewOffset.virtualHeight);
 const stock=cityWalls(data.palette,float(.55)),macro=cityWalls(data.palette,float(.55),undefined,true,amount,pixelCone);
 const tag=floor(attribute('roofArt','float').add(.25)),marker=floor(tag.div(4194304));
 const a=attribute('tone','vec4').mul(255),b=floor(a.x.add(.5)),as=b.sub(step(127.5,b).mul(128)),is=as.equal(18).or(as.equal(19));
 const allowed=marker.equal(1).and(normalWorldGeometry.y.greaterThan(.6)).or(marker.equal(2).and(abs(normalWorldGeometry.y).lessThan(.6))).and(is).and(positionWorld.sub(cameraPosition).length().greaterThan(62));
 const audit=new THREE.MeshBasicNodeMaterial({toneMapped:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
 audit.colorNode=select(allowed,vec3(0,1,0),vec3(1,0,1));
 const whole=new Whole(stock,new Map(data.rows.map(r=>[r.id,r.stockRoom])),'Exact original source roof-bank geometry');
 for(const row of data.rows){const x=row.stock,g=toGeometry({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:x.paint?b64(x.paint,Uint8Array):undefined,idx:b64(x.idx,Uint32Array),at:x.at});g.setAttribute('roofArt',new THREE.BufferAttribute(b64(row.tag,Float32Array),1));whole.add(row.id,g,x.at);g.dispose();}
 scene.add(whole.mesh);assert(whole.mesh instanceof Joined,'native Whole/Joined');
 const device=renderer.backend.device,queue=device.queue;state.pipelineSamples=[];for(const key of ['createRenderPipeline','createRenderPipelineAsync']){const old=device[key];device[key]=function(desc){state.pipelineSamples.push(desc.multisample?.count??1);return Reflect.apply(old,this,[desc]);};}assert(renderer.samples===0,'hardware MSAA disabled');
 const attrs=Object.entries({index:whole.mesh.geometry.index,...whole.mesh.geometry.attributes});
 const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
 const readGpu=async()=>{let r={};for(const [name,a] of attrs){const src=renderer.backend.get(a).buffer;assert(src&&src.usage&GPUBufferUsage.COPY_SRC,'actual GPU source buffer '+name);const dst=device.createBuffer({size:src.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});const enc=device.createCommandEncoder();enc.copyBufferToBuffer(src,0,dst,0,src.size);queue.submit([enc.finish()]);await dst.mapAsync(GPUMapMode.READ);r[name]={bytes:src.size,sha256:await digest(dst.getMappedRange())};dst.unmap();dst.destroy();}return r;};
 const render=async()=>{renderer.render(scene,camera);await queue.onSubmittedWorkDone();for(let i=0;i<2;i++)await Promise.race([new Promise(r=>requestAnimationFrame(()=>r())),new Promise(r=>setTimeout(r,40))]);};
 const readLinear=async()=>{const target=renderer._getFrameBufferTarget();assert(target?.isPostProcessingRenderTarget&&target.samples===0&&target.width===w&&target.height===h,'actual native same-render pre-tone framebuffer');const raw=await renderer.readRenderTargetPixelsAsync(target,0,0,w,h);const gt=renderer.backend.get(target.texture).texture;assert(raw.byteLength===w*h*8&&gt.format==='rgba16float','exact RGBA16F pre-tone source');return{bytes:raw.byteLength,sha256:await digest(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)),format:gt.format}};
 window.previewFrame=async mode=>{whole.mesh.material=mode==='audit'?audit:mode==='stock'?stock:macro;amount.value=mode==='candidate'?1:0;await render();return{mode,gpu:await readGpu(),linear:await readLinear(),draws:whole.mesh.draws,errors:[...state.errors],pipelineSamples:[...state.pipelineSamples]}};
 state.stage='stock native shader prewarm';await render();state.stage='ready';state.backend='WebGPU';state.nativeInfo=data.nativeInfo;state.name=name;state.rows=data.rows.length;state.camera=data.camera;state.geometryBytes=whole.bytes;state.actualVertices=attrs.find(x=>x[0]==='position')[1].count;state.sourceTagCount=data.rows.reduce((n,r)=>n+r.marked,0);
}catch(e){state.stage='failed';state.failure=String(e.stack??e);console.error(state.failure);}
