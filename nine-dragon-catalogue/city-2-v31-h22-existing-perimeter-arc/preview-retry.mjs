import * as THREE from 'three/webgpu';
import {float} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';
import {toGeometry} from './source/src/page/draw.ts';
import {Whole,Joined,moves} from './source/src/draw/whole.ts';
import {GIVEN} from './source/src/draw/uploaded.ts';
window.preview={stage:'start',errors:[],returns:[]};
const state=window.preview, status=document.getElementById('status'),setStage=x=>{state.stage=x;status.textContent=x};
window.addEventListener('unhandledrejection',e=>state.errors.push(String(e.reason?.stack??e.reason)));
const assert=(yes,why)=>{if(!yes)throw Error(why)};
const b64=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const data=await fetch('./whole-preview-data.json.gz').then(r=>{if(!r.ok)throw Error('data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
const allRows=data.rows;const contextRows=allRows.filter(r=>!r.phaseBank);data.rows=allRows.filter(r=>r.phaseBank);state.contextCells=contextRows.map(r=>r.id);state.pin=data.nativeInfo.source;state.camera=data.camera;state.cells=data.rows.map(({stock,candidate,folded,...r})=>r);state.accepted=data.accepted;state.held=data.held;
const mesh=x=>({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:x.paint?b64(x.paint,Uint8Array):undefined,idx:b64(x.idx,Uint32Array),phase:x.phase?b64(x.phase,Float32Array):undefined,relief:x.relief?b64(x.relief,Float32Array):undefined,parentNormal:x.parentNormal?b64(x.parentNormal,Int8Array):undefined,reliefDepth:x.reliefDepth?b64(x.reliefDepth,Float32Array):undefined,at:x.at});
const geom=m=>{const g=toGeometry(m);if(m.phase)g.setAttribute('facadePhase',new THREE.BufferAttribute(m.phase,1));if(m.relief)g.setAttribute('facadeReliefKind',new THREE.BufferAttribute(m.relief,1));if(m.parentNormal)g.setAttribute('facadeParentNormal',new THREE.BufferAttribute(m.parentNormal,4,true));if(m.reliefDepth)g.setAttribute('facadeReliefDepth',new THREE.BufferAttribute(m.reliefDepth,1));return g};
const q=new URLSearchParams(location.search),w=Number(q.get('w')??640),h=Number(q.get('h')??400);
const renderer=new THREE.WebGPURenderer({antialias:q.get('aa')==='1'});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
const begin=performance.now();
try{
 setStage('renderer init');await renderer.init();state.backend=renderer.backend.isWebGPUBackend?'WebGPU':renderer.backend.isWebGLBackend?'WebGL2':'unknown';
 assert(state.backend==='WebGPU','Whole GPU retirement test requires WebGPU');state.rendererRequestedMSAA=q.get('aa')==='1';state.rendererSamples=renderer.samples;state.currentSamples=renderer.currentSamples;assert(renderer.samples===(state.rendererRequestedMSAA?4:0),'renderer AA configuration mismatch');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x758b9b);scene.add(new THREE.HemisphereLight(0xd6e6ff,0x5c4835,2.3));const sun=new THREE.DirectionalLight(0xffedce,3.1);sun.position.set(-80,350,120);scene.add(sun);
 const camera=new THREE.PerspectiveCamera(data.camera.fov,w/h,data.camera.near??.1,2400);camera.position.fromArray(data.camera.eye);if(data.camera.up)camera.up.fromArray(data.camera.up);if(data.camera.quat)camera.quaternion.fromArray(data.camera.quat);else camera.lookAt(new THREE.Vector3(...data.camera.target));camera.updateMatrixWorld();
 setStage('actual Whole and cityWalls graph');
 const originalMaterial=cityWalls(data.palette,float(.55)),material=cityWalls(data.palette,float(.55),undefined,true,true),projectionMaterial=cityWalls(data.palette,float(.55),undefined,true,true,true,0),blendedMaterial=cityWalls(data.palette,float(.55),undefined,true,true,true,.65),depthMaterial=cityWalls(data.palette,float(.55),undefined,true,true,true,.65,true),rooms=new Map(data.rows.map(r=>[r.id,r.capacity])),whole=new Whole(material,rooms,'H22 exact current group0 ring radial source FAR test');
 const contextWhole=new Whole(originalMaterial,new Map(contextRows.map(r=>[r.id,r.stockRoom])),'unchanged native context');for(const r of contextRows){const m=mesh(r.stock),g=toGeometry(m);contextWhole.add(r.id,g,m.at);g.dispose();}scene.add(contextWhole.mesh);
 const queue=renderer.backend.device.queue,device=renderer.backend.device;
 state.actualRenderPipelines=[];for(const name of ['createRenderPipeline','createRenderPipelineAsync']){const orig=device[name];device[name]=function(descriptor){state.actualRenderPipelines.push({api:name,label:descriptor.label??'',count:descriptor.multisample?.count??1});return Reflect.apply(orig,this,[descriptor]);};}
 const atr=()=>Object.entries({index:whole.mesh.geometry.index,...whole.mesh.geometry.attributes});
 const cpuBytes=()=>atr().map(([name,a])=>({name,arrayLength:a.array.length,byteLength:a.array.byteLength,count:a.count,version:a.version}));
 const gpuBuffers=()=>atr().map(([name,a])=>{const b=renderer.backend.get(a).buffer;return {name,size:b?.size??null,usage:b?.usage??null,copySource:!!(b?.usage&GPUBufferUsage.COPY_SRC),uploadedVersion:renderer._attributes?.get(a)?.version??null,version:a.version}});
 const readback=q.get('readback')==='1',gpuHistory=[];let baselineGPU=null;
 const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
 const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
 const readActualGPU=async()=>{
  const result={};for(const [name,a] of atr()){
   const source=renderer.backend.get(a).buffer;assert(source&&source.size%4===0&&!!(source.usage&GPUBufferUsage.COPY_SRC),'true backend GPU COPY_SRC buffer expected '+name);
   const staging=device.createBuffer({size:source.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
   const encoder=device.createCommandEncoder();encoder.copyBufferToBuffer(source,0,staging,0,source.size);queue.submit([encoder.finish()]);
   await staging.mapAsync(GPUMapMode.READ);result[name]=new Uint8Array(staging.getMappedRange()).slice();staging.unmap();staging.destroy();
  }return result;
 };
 const diff=(a,b)=>{assert(a.length===b.length,'GPU byte length mismatch');let n=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])n++;return n};
 const expectedGPU=mode=>{
  assert(baselineGPU,'baseline real GPU map required');const out=Object.fromEntries(Object.entries(baselineGPU).map(([n,a])=>[n,a.slice()]));const ranges={};
  if(mode!=='stock')for(const [j,row] of data.rows.entries())if(row.changed){
   const m=mesh(row[mode]),g=geom(m);moves(g,m.at);const info=whole.mesh._geometryInfo[j];
   for(const [name,attr] of atr()){
    let from,off;
    if(name==='index'){
      const ind=g.index.array,idx=new Uint32Array(info.reservedIndexCount).fill(info.vertexStart);
      for(let k=0;k<ind.length;k++)idx[k]=ind[k]+info.vertexStart;
      from=idx;off=info.indexStart*4;
    }else{
      const a=g.attributes[name].array,r=new a.constructor(info.reservedVertexCount*attr.itemSize);r.set(a);from=r;off=info.vertexStart*attr.itemSize*a.BYTES_PER_ELEMENT;
    }
    const b=bytes(from);assert(off%4===0&&b.length%4===0&&off+b.length<=out[name].length,'native reserved byte region mismatch');
    out[name].set(b,off);(ranges[name]??=[]).push([off,off+b.length]);
   }g.dispose();
  }
  return {out,ranges};
 };
 const verifyGPU=async(mode)=>{
   const actual=await readActualGPU(),expected=expectedGPU(mode),res=[];
   for(const [name,a] of Object.entries(actual)){
    const changed=diff(a,baselineGPU[name]),err=diff(a,expected.out[name]);assert(err===0,'actual GPU disagrees with independently packed native expected data '+mode+' '+name+' bytes='+err);
    let offTarget=0;for(let i=0;i<a.length;i++)if(a[i]!==baselineGPU[name][i]&&!(expected.ranges[name]??[]).some(([l,h])=>i>=l&&i<h))offTarget++;
    assert(offTarget===0,'GPU bytes changed outside actual target native slot ranges');
    res.push({name,bytes:a.length,changedVsInitialGPU:changed,changedOutsideTargetRanges:offTarget,bytesDisagreeWithExpected:err,sha256:await digest(a),targetRanges:expected.ranges[name]??[]});
   }
   gpuHistory.push({mode,buffers:res});state.gpuHistory=gpuHistory;return res;
 };
 const add=(row,mode)=>{const m=mesh(row[mode]);assert(m.idx.length%3===0,'invalid triangle indices');const g=geom(m);whole.add(row.id,g,m.at);g.dispose();};
 for(const row of data.rows)add(row,'stock');
 scene.add(whole.mesh);
 assert(data.rows.every(r=>whole.has(r.id)),'all reserved slots must be present before tick');
 state.wholeClass=whole instanceof Whole?'Whole':'unexpected';state.batchClass=whole.mesh instanceof Joined?'Joined':'unexpected';state.batchIsBatchedMesh=whole.mesh.isBatchedMesh===true&&whole.mesh instanceof THREE.BatchedMesh;
 state.nativeReservedBytes=whole.bytes;state.contextReservedBytes=contextWhole.bytes;state.slotRooms=whole.mesh.slots.map((s,i)=>({cell:data.rows[i].id,start:s.start,room:s.room,bare:s.bare}));
 assert(state.batchIsBatchedMesh&&state.batchClass==='Joined','actual source Joined/Indexed/Three BatchedMesh required');
 state.cpuBeforeRetire=cpuBytes();
 async function render(){
  renderer.render(scene,camera);await queue.onSubmittedWorkDone();for(let i=0;i<2;i++)await Promise.race([new Promise(r=>requestAnimationFrame(()=>r())),new Promise(r=>setTimeout(r,50))]);
 }
 setStage('prewarming all source materials with stock-zero bytes');whole.mesh.material=originalMaterial;await render();whole.mesh.material=blendedMaterial;await render();whole.mesh.material=depthMaterial;await render();setStage('rendering optional stock before native Whole.tick');
 state.gpuBeforeRetire=gpuBuffers();
 if(readback){baselineGPU=await readActualGPU();state.gpuInitialCPUComparison=[];for(const [name,a] of atr()){
  const gpu=baselineGPU[name],cpu=bytes(a.array),d=diff(gpu,cpu);assert(d===0,'GPU first upload was not byte-exact CPU native geometry '+name);
  state.gpuInitialCPUComparison.push({name,bytes:gpu.length,disagree:d,sha256:await digest(gpu)});
 }}
 const retired=whole.tick(renderer);state.contextTick=contextWhole.tick(renderer);
 state.wholeTickReturned=retired;state.cpuAfterRetire=cpuBytes();state.given=Array.from(GIVEN.entries());
 assert(retired===true,'actual Whole.tick did not retire after completed GPU draw');
 assert(state.cpuAfterRetire.every(a=>a.byteLength===0),'all CPU geometry arrays should be retired');
 assert(state.gpuBeforeRetire.every(b=>b.size>0&&b.uploadedVersion===b.version),'every real GPU buffer must be uploaded at current attribute version');
 state.initialDraws=whole.mesh.draws;
 let last='stock';
 window.previewFrame=async (mode,camIndex=0)=>{
   assert(['stock','candidate','original','projected','blended','stock-blended','depth','stock-depth'].includes(mode),'unsupported mode');setStage('rendering '+mode);const geometryMode=['candidate','projected','blended','depth'].includes(mode)?'candidate':'stock';
   const cam=data.cameras[camIndex];camera.position.fromArray(cam.eye);camera.fov=cam.fov;camera.near=cam.near??.1;camera.updateProjectionMatrix();if(cam.up)camera.up.fromArray(cam.up);if(cam.quat)camera.quaternion.fromArray(cam.quat);else camera.lookAt(new THREE.Vector3(...cam.target));camera.updateMatrixWorld();
   whole.mesh.material=mode==='original'?originalMaterial:mode==='projected'?projectionMaterial:['depth','stock-depth'].includes(mode)?depthMaterial:['blended','stock-blended'].includes(mode)?blendedMaterial:material;
   const changed=geometryMode!==last?data.rows.filter(r=>r.changed):[];
   for(const r of changed)add(r,geometryMode);
   assert(cpuBytes().every(a=>a.byteLength===0),'Whole re-add must keep CPU arrays retired');
   // Await direct GPU queue writes before drawing and await the actual frame submission.
   await queue.onSubmittedWorkDone();await render();
   last=geometryMode;if(readback)await verifyGPU(geometryMode);
   const info=whole.mesh._geometryInfo;
   const returned={mode,rewrites:changed.map(r=>r.id),retired:whole.tick(renderer),cpu:cpuBytes(),gpu:gpuBuffers(),draws:whole.mesh.draws,slotCounts:info.map((x,i)=>({cell:data.rows[i].id,indexCount:x.indexCount,vertexCount:x.vertexCount,reservedIndexCount:x.reservedIndexCount,reservedVertexCount:x.reservedVertexCount})),elapsedMS:performance.now()-begin};
   assert(returned.retired,'Whole should remain retired');
   assert(returned.slotCounts.every((i,j)=>i.indexCount===data.rows[j][geometryMode+'Triangles']*3),'whole actual index count mismatches source');
   state.returns.push(returned);state.mode=mode;state.ms=performance.now()-begin;setStage('ready '+mode);status.style.display='none';return {...state,lastFrame:returned};
 };
 await window.previewFrame('stock-depth');
}catch(e){state.errors.push(String(e?.stack??e));setStage('failed');}
