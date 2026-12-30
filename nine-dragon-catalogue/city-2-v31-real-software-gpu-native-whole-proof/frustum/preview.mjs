import * as THREE from 'three/webgpu';
import {float} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';
import {toGeometry} from './source/src/page/draw.ts';
import {Whole,Joined,moves} from './source/src/draw/whole.ts';
import {SharedMeshes} from './source/src/draw/shared.ts';
import {GIVEN} from './source/src/draw/uploaded.ts';
window.preview={stage:'start',errors:[],returns:[]};
const state=window.preview, status=document.getElementById('status'),setStage=x=>{state.stage=x;status.textContent=x};
window.addEventListener('unhandledrejection',e=>state.errors.push(String(e.reason?.stack??e.reason)));
const assert=(yes,why)=>{if(!yes)throw Error(why)};
const b64=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const data=await fetch('./whole-preview-data.json.gz').then(r=>{if(!r.ok)throw Error('data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
state.pin=data.nativeInfo.source;state.camera=data.camera;state.cells=data.rows.map(({stock,candidate,...r})=>r);state.accepted=data.accepted;state.held=data.held;
const mesh=x=>({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:x.paint?b64(x.paint,Uint8Array):undefined,idx:b64(x.idx,Uint32Array),at:x.at});
const q=new URLSearchParams(location.search),w=Number(q.get('w')??640),h=Number(q.get('h')??400);
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
const begin=performance.now();
try{
 setStage('renderer init');await renderer.init();state.backend=renderer.backend.isWebGPUBackend?'WebGPU':renderer.backend.isWebGLBackend?'WebGL2':'unknown';
 assert(state.backend==='WebGPU','Whole GPU retirement test requires WebGPU');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x758b9b);scene.add(new THREE.HemisphereLight(0xd6e6ff,0x5c4835,2.3));const sun=new THREE.DirectionalLight(0xffedce,3.1);sun.position.set(-80,350,120);scene.add(sun);
 const camera=new THREE.PerspectiveCamera(data.camera.fov,w/h,.2,2400);camera.position.fromArray(data.camera.eye);camera.lookAt(new THREE.Vector3(...data.camera.target));camera.updateMatrixWorld();
 setStage('actual Whole and cityWalls graph');
 const material=cityWalls(data.palette,float(.55));
 const nearRows=data.rows.filter(r=>r.tier==='near'),farRows=data.rows.filter(r=>r.tier==='far');
 assert(nearRows.length&&farRows.length,'current native near and FAR frustum rows required');
 // Current source drawing.near() is SharedMeshes. Preserve it as stock; no art replacement enters near.
 const nearMeshes=new SharedMeshes(material,{name:'Exact stock native near cells',shadow:false});
 for(const row of nearRows){const m=mesh(row.stock),g=toGeometry(m);nearMeshes.add(row.id,g,new THREE.Matrix4().makeTranslation(...m.at));g.dispose();}
 scene.add(nearMeshes.group);state.nearSource=nearMeshes.stats;
 const rooms=new Map(farRows.map(r=>[r.id,r.capacity])),whole=new Whole(material,rooms,'V3.1 exact frustum FAR test');
 state.frustumSourceCells=data.rows.length;state.frustumStockTriangles=data.rows.reduce((n,r)=>n+r.stockTriangles,0);state.frustumCandidateTriangles=data.rows.reduce((n,r)=>n+r.candidateTriangles,0);state.nearTriangles=nearRows.reduce((n,r)=>n+r.stockTriangles,0);state.farTriangles=farRows.reduce((n,r)=>n+r.stockTriangles,0);
 
 const queue=renderer.backend.device.queue,device=renderer.backend.device;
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
  if(mode==='candidate')for(const [j,row] of farRows.entries())if(row.changed){
   const m=mesh(row.candidate),g=toGeometry(m);moves(g,m.at);const info=whole.mesh._geometryInfo[j];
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
 const add=(row,mode)=>{const m=mesh(row[mode]);assert(m.idx.length%3===0,'invalid triangle indices');const g=toGeometry(m);whole.add(row.id,g,m.at);g.dispose();};
 for(const row of farRows)add(row,'stock');
 scene.add(whole.mesh);
 assert(farRows.every(r=>whole.has(r.id)),'all reserved slots must be present before tick');
 state.wholeClass=whole instanceof Whole?'Whole':'unexpected';state.batchClass=whole.mesh instanceof Joined?'Joined':'unexpected';state.batchIsBatchedMesh=whole.mesh.isBatchedMesh===true&&whole.mesh instanceof THREE.BatchedMesh;
 state.nativeReservedBytes=whole.bytes;state.slotRooms=whole.mesh.slots.map((s,i)=>({cell:farRows[i].id,start:s.start,room:s.room,bare:s.bare}));
 assert(state.batchIsBatchedMesh&&state.batchClass==='Joined','actual source Joined/Indexed/Three BatchedMesh required');
 state.cpuBeforeRetire=cpuBytes();
 async function render(){
  renderer.render(scene,camera);await queue.onSubmittedWorkDone();
 }
 setStage('rendering stock before native Whole.tick');await render();
 state.gpuBeforeRetire=gpuBuffers();
 if(readback){baselineGPU=await readActualGPU();state.gpuInitialCPUComparison=[];for(const [name,a] of atr()){
  const gpu=baselineGPU[name],cpu=bytes(a.array),d=diff(gpu,cpu);assert(d===0,'GPU first upload was not byte-exact CPU native geometry '+name);
  state.gpuInitialCPUComparison.push({name,bytes:gpu.length,disagree:d,sha256:await digest(gpu)});
 }}
 const retired=whole.tick(renderer);
 state.wholeTickReturned=retired;state.cpuAfterRetire=cpuBytes();state.given=Array.from(GIVEN.entries());
 assert(retired===true,'actual Whole.tick did not retire after completed GPU draw');
 assert(state.cpuAfterRetire.every(a=>a.byteLength===0),'all CPU geometry arrays should be retired');
 assert(state.gpuBeforeRetire.every(b=>b.size>0&&b.uploadedVersion===b.version),'every real GPU buffer must be uploaded at current attribute version');
 state.initialDraws=whole.mesh.draws;
 let last='stock';
 window.previewFrame=async mode=>{
   assert(mode==='stock'||mode==='candidate','unsupported mode');setStage('rendering '+mode);
   const changed=mode!==last?farRows.filter(r=>r.changed):[];
   for(const r of changed)add(r,mode);
   assert(cpuBytes().every(a=>a.byteLength===0),'Whole re-add must keep CPU arrays retired');
   // Await direct GPU queue writes before drawing and await the actual frame submission.
   await queue.onSubmittedWorkDone();await render();
   last=mode;if(readback)await verifyGPU(mode);
   const info=whole.mesh._geometryInfo;
   const returned={mode,rewrites:changed.map(r=>r.id),retired:whole.tick(renderer),cpu:cpuBytes(),gpu:gpuBuffers(),draws:whole.mesh.draws,slotCounts:info.map((x,i)=>({cell:farRows[i].id,indexCount:x.indexCount,vertexCount:x.vertexCount,reservedIndexCount:x.reservedIndexCount,reservedVertexCount:x.reservedVertexCount})),elapsedMS:performance.now()-begin};
   assert(returned.retired,'Whole should remain retired');
   assert(returned.slotCounts.every((i,j)=>i.indexCount===farRows[j][mode+'Triangles']*3),'whole actual index count mismatches source');
   state.returns.push(returned);state.mode=mode;state.ms=performance.now()-begin;setStage('ready '+mode);status.style.display='none';return {...state,lastFrame:returned};
 };
 await window.previewFrame('stock');
}catch(e){state.errors.push(String(e?.stack??e));setStage('failed');}
