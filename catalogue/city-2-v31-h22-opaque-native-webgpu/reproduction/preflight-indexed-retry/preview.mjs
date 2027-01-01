import * as THREE from 'three/webgpu';
import {float,attribute} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';
import {toGeometry} from './source/src/page/draw.ts';
import {Whole,Joined,moves} from './source/src/draw/whole.ts';
import {GIVEN} from './source/src/draw/uploaded.ts';
window.preview={stage:'start',errors:[],returns:[]};
const state=window.preview, status=document.getElementById('status'),setStage=x=>{state.stage=x;status.textContent=x};
window.addEventListener('unhandledrejection',e=>state.errors.push(String(e.reason?.stack??e.reason)));
const assert=(yes,why)=>{if(!yes)throw Error(why)};
const b64=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const mode=new URLSearchParams(location.search).get('set')??'service',sets={service:'whole-preview-city-service-decks.json.gz',tower:'whole-preview-city-tower-edge-support.json.gz'};assert(sets[mode],'unknown prepared source subset');const data=await fetch('./'+sets[mode]).then(r=>{if(!r.ok)throw Error('data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
const maskData=await fetch('./mask-'+mode+'.json.gz').then(r=>{assert(r.ok,'mask input fetch');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
assert(maskData.sourcePin===data.nativeInfo.source&&maskData.previewOwnerCount===data.accepted&&maskData.rows.length===data.rows.length,'exact native source mask dataset binding');
assert(data.nativeInfo.source==='854c5ef61bb0f3c9c8b8d782481c63d98c72c081','stale source pin');assert(data.accepted>0&&data.accepted<=48,'bounded exact current source owner scope');assert(data.rows.filter(r=>r.changed).length>0,'exact current candidate cells');state.pin=data.nativeInfo.source;state.camera=data.camera;state.cameras={source:data.camera,inspection:data.inspection};state.lens='source';state.cells=data.rows.map(({stock,candidate,...r})=>r);state.accepted=data.accepted;state.held=data.held;
const mesh=x=>({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:x.paint?b64(x.paint,Uint8Array):undefined,idx:b64(x.idx,Uint32Array),at:x.at});
const q=new URLSearchParams(location.search),w=Number(q.get('w')??640),h=Number(q.get('h')??400);
const renderer=new THREE.WebGPURenderer({antialias:false});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
const begin=performance.now();
try{
 setStage('renderer init');await renderer.init();state.backend=renderer.backend.isWebGPUBackend?'WebGPU':renderer.backend.isWebGLBackend?'WebGL2':'unknown';
 assert(state.backend==='WebGPU','Whole GPU retirement test requires WebGPU');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x758b9b);scene.add(new THREE.HemisphereLight(0xd6e6ff,0x5c4835,2.3));const sun=new THREE.DirectionalLight(0xffedce,3.1);sun.position.set(-80,350,120);scene.add(sun);
 const camera=new THREE.PerspectiveCamera(data.camera.fov,w/h,.2,2400);const setCamera=lens=>{const shot=state.cameras[lens];assert(shot,'unknown source lens');state.lens=lens;state.camera=shot;camera.fov=shot.fov;camera.position.fromArray(shot.eye);camera.up.fromArray(shot.up??[0,1,0]);if(shot.quat)camera.quaternion.fromArray(shot.quat);else camera.lookAt(new THREE.Vector3(...shot.target));camera.updateProjectionMatrix();camera.updateMatrixWorld();};setCamera('source');
 setStage('actual Whole and cityWalls graph');
 const material=cityWalls(data.palette,float(.55)),rooms=new Map(data.rows.map(r=>[r.id,r.capacity])),whole=new Whole(material,rooms,'V3.1 actual source FAR test');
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
  if(mode==='candidate')for(const [j,row] of data.rows.entries())if(row.changed){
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
 for(const row of data.rows)add(row,'stock');
 scene.add(whole.mesh);
 assert(data.rows.every(r=>whole.has(r.id)),'all reserved slots must be present before tick');
 state.wholeClass=whole instanceof Whole?'Whole':'unexpected';state.batchClass=whole.mesh instanceof Joined?'Joined':'unexpected';state.batchIsBatchedMesh=whole.mesh.isBatchedMesh===true&&whole.mesh instanceof THREE.BatchedMesh;
 state.nativeReservedBytes=whole.bytes;state.slotRooms=whole.mesh.slots.map((s,i)=>({cell:data.rows[i].id,start:s.start,room:s.room,bare:s.bare}));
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
   const changed=mode!==last?data.rows.filter(r=>r.changed):[];
   for(const r of changed)add(r,mode);
   assert(cpuBytes().every(a=>a.byteLength===0),'Whole re-add must keep CPU arrays retired');
   // Await direct GPU queue writes before drawing and await the actual frame submission.
   await queue.onSubmittedWorkDone();await render();
   last=mode;if(readback)await verifyGPU(mode);
   const info=whole.mesh._geometryInfo;
   const returned={mode,lens:state.lens,camera:state.camera,rewrites:changed.map(r=>r.id),retired:whole.tick(renderer),cpu:cpuBytes(),gpu:gpuBuffers(),draws:whole.mesh.draws,slotCounts:info.map((x,i)=>({cell:data.rows[i].id,indexCount:x.indexCount,vertexCount:x.vertexCount,reservedIndexCount:x.reservedIndexCount,reservedVertexCount:x.reservedVertexCount})),elapsedMS:performance.now()-begin};
   assert(returned.retired,'Whole should remain retired');
   assert(returned.slotCounts.every((i,j)=>i.indexCount===data.rows[j][mode+'Triangles']*3),'whole actual index count mismatches source');
   state.returns.push(returned);state.mode=mode;state.ms=performance.now()-begin;setStage('ready '+mode);status.style.display='none';return {...state,lastFrame:returned};
 };
 // Independent GPU source-owner projected mask: original exact packed cell
 // positions and indices, same eye/lens, native world-space translation,
 // same polygon-offset/front-face/depth order, with no source material color.
 // Black=context, red=selected original side/new non-top, green=selected lower,
 // blue=exact original upper cap EXCLUDED from side/lower union.
 const masks=new Map();state.maskReceipts=[];
 function maskScene(mode){
   if(masks.has(mode))return masks.get(mode);
   const ms=new THREE.Scene();ms.background=new THREE.Color(0x000000);
   const mat=new THREE.MeshBasicNodeMaterial({toneMapped:false,side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2,depthTest:true,depthWrite:true});
   mat.colorNode=attribute('maskColor','vec3');
   const mw=new Whole(mat,new Map(data.rows.map(r=>[r.id,r.capacity])),'exact native indexed source projection mask');
   const rec=[];for(const [j,row]of data.rows.entries()){
     const m=mesh(row[mode]),src=maskData.rows[j];
     assert(src.id===row.id&&src[mode+'Triangles']===m.idx.length/3,'native mask row identity '+row.id);
     const tags=b64(src[mode+'Tags'],Uint8Array),g=toGeometry(m),idx=g.index.array,n=g.attributes.position.count;
     assert(tags.length===idx.length/3,'mask triangle count');
     const c=new Float32Array(n*3),vd=new Int8Array(n);vd.fill(-1);let h=[0,0,0,0];
     for(let k=0;k<idx.length;k++){
       const t=tags[Math.floor(k/3)],v=idx[k];assert(t<=3,'mask source tag');
       // Combined side/lower label, so compacted side and lower corner attributes
       // are allowed to share actual index vertices. Exact source upper cap has
       // separate native vertices and must never share target label.
       const code=t===0?0:t===3?2:1;assert(vd[v]===-1||vd[v]===code,'mask source vertex class collision');
       vd[v]=code;if(k%3===0)h[t]++;
     }
     for(let v=0;v<n;v++)if(vd[v]===1)c[v*3]=1;else if(vd[v]===2)c[v*3+2]=1;
     g.setAttribute('maskColor',new THREE.BufferAttribute(c,3));mw.add(row.id,g,m.at);g.dispose();
     rec.push({id:row.id,contextTriangles:h[0],sideTriangles:h[1],lowerTriangles:h[2],upperExcludedTriangles:h[3],exactNativeIndexedVertexCount:n,exactNativeIndexedIndexCount:idx.length});
   }
   ms.add(mw.mesh);assert(mw.mesh instanceof Joined,'actual indexed mask native batching');const result={scene:ms,whole:mw,rows:rec};masks.set(mode,result);return result;
 }
 window.previewMask=async(mode,lens)=>{
   assert(mode==='stock'||mode==='candidate','mask mode');setCamera(lens);
   setStage('rendering independent indexed projected mask '+mode);
   const q=maskScene(mode),tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;
   renderer.render(q.scene,camera);await queue.onSubmittedWorkDone();renderer.toneMapping=tm;
   const rec={mode,lens,camera:state.camera,rows:q.rows,scope:'GPU projected exact native indexed Whole owner side/lower combined red mask; original upper blue excluded. No-tone mapping. No game shader visual.'};
   state.maskReceipts.push(rec);status.style.display='none';setStage('ready independent mask');return rec;
 };
 window.previewLens=async lens=>{setCamera(lens);return window.previewFrame('stock');};
 await window.previewFrame('stock');
}catch(e){state.errors.push(String(e?.stack??e));setStage('failed');}
