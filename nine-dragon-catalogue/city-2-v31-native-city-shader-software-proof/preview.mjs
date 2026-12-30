import * as THREE from 'three/webgpu';
import {float} from 'three/tsl';
import {cityWalls} from './source/pages/city/look.ts';
import {toGeometry} from './source/src/page/draw.ts';
window.preview={stage:'start',errors:[]};const state=window.preview, status=document.getElementById('status'), setStage=x=>{state.stage=x;status.textContent=x};
window.addEventListener('unhandledrejection',e=>state.errors.push(String(e.reason?.stack??e.reason)));
const b64=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const data=await fetch('./native-preview-data.json.gz').then(r=>{if(!r.ok)throw Error('data '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()});
state.pin=data.nativeInfo.source;state.camera=data.camera;state.cells=data.rows.map(r=>({id:r.id,stockTriangles:r.stockTriangles,candidateTriangles:r.candidateTriangles}));
const mesh=x=>({pos:b64(x.pos,Float32Array),nrm:b64(x.nrm,Int8Array),paint:x.paint?b64(x.paint,Uint8Array):undefined,idx:b64(x.idx,Uint32Array),at:x.at});
const q=new URLSearchParams(location.search),w=Number(q.get('w')??640),h=Number(q.get('h')??400);
const renderer=new THREE.WebGPURenderer({antialias:false,forceWebGL:q.get('backend')==='webgl'});renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.body.append(renderer.domElement);
try{
setStage('renderer init');await renderer.init();state.backend=renderer.backend.isWebGPUBackend?'WebGPU':renderer.backend.isWebGLBackend?'WebGL2':'unknown';
const scene=new THREE.Scene();scene.background=new THREE.Color(0x758b9b);scene.add(new THREE.HemisphereLight(0xd6e6ff,0x5c4835,2.3));const sun=new THREE.DirectionalLight(0xffedce,3.1);sun.position.set(-80,350,120);scene.add(sun);
const camera=new THREE.PerspectiveCamera(data.camera.fov,w/h,.2,2400);camera.position.fromArray(data.camera.eye);camera.lookAt(new THREE.Vector3(...data.camera.target));camera.updateMatrixWorld();
setStage('actual cityWalls graph');const material=cityWalls(data.palette,float(0.55));const banks=[];
for(const r of data.rows){const a=new THREE.Mesh(toGeometry(mesh(r.stock)),material),b=new THREE.Mesh(toGeometry(mesh(r.candidate)),material);a.position.fromArray(r.stock.at);b.position.fromArray(r.candidate.at);b.visible=false;scene.add(a,b);banks.push({a,b});}
const begin=performance.now();
window.previewFrame=async mode=>{for(const {a,b} of banks){a.visible=mode==='stock';b.visible=mode==='candidate';}setStage('rendering '+mode);await renderer.renderAsync(scene,camera);if(renderer.backend.device?.queue) await renderer.backend.device.queue.onSubmittedWorkDone();state.mode=mode;state.ms=performance.now()-begin;setStage('ready '+mode);status.style.display='none';return {...state};};
await window.previewFrame('stock');
}catch(e){state.errors.push(String(e?.stack??e));setStage('failed');}
