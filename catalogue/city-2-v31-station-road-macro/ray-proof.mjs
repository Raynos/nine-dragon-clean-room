import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const [work,publish,variant]=process.argv.slice(2); const planar=variant==="planar";
const d=JSON.parse(readFileSync(join(work,'route-render-manifest.json'))),src=JSON.parse(gunzipSync(readFileSync(join(publish,'source-native.json.gz')))),f=JSON.parse(gunzipSync(readFileSync(join(publish,'placements.json.gz'))));
const R=d.route,r=src.targets[0].rows[0];
const T=THREE, camera=new T.PerspectiveCamera(R.fov,1.6,.1,2400);camera.position.fromArray(R.eyes);camera.lookAt(new T.Vector3(...R.target));camera.updateMatrixWorld();
function mesh(k){
 const p=readFileSync(join(work,k+'-pos.bin')),i=readFileSync(join(work,k+'-idx.bin')),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(p.buffer,p.byteOffset,p.byteLength/4),3));geo.setIndex(new T.BufferAttribute(new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),1));
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));m.updateMatrixWorld();geo.computeBoundingBox();geo.computeBoundingSphere();return m;
}
const stock=mesh('route-stock'),trial=mesh(planar?'route-planar':'route-trial'),host=new T.Mesh(new T.BoxGeometry(...r.half.map(x=>x*2)),new T.MeshBasicMaterial({side:T.DoubleSide}));host.position.fromArray(r.center);host.quaternion.set(r.rot.x,r.rot.y,r.rot.z,r.rot.w);host.updateMatrixWorld();
const ray=new T.Raycaster();ray.far=1800; const hist=[];
for(const [width,height] of [[36,22],[144,90]]){
 const h={grid:[width,height],rays:0,stockHostFirst:0,candidateVisible:0,candidateOverNonhost:0,stockHostNoCandidate:0,perFamily:{},perPanel:new Set()};
 let bounds=[],j=0;
 for(const p of f.accepted){bounds.push({p,end:j+(planar?2:p.triangles)});j+=planar?2:p.triangles;}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const px=(x+.5)/width*1280,py=(y+.5)/height*800;
  if(px<d.bounds[0]-8||px>d.bounds[2]+8||py<d.bounds[1]-8||py>d.bounds[3]+8)continue;
  h.rays++;ray.setFromCamera(new T.Vector2(2*(x+.5)/width-1,1-2*(y+.5)/height),camera);
  const a=ray.intersectObject(host)[0],b=ray.intersectObject(stock)[0],c=ray.intersectObject(trial)[0],stockhost=a&&b&&Math.abs(a.distance-b.distance)<.005;
  if(stockhost)h.stockHostFirst++;
  if(c&&(!b||c.distance<b.distance+.001)){
   if(stockhost&&Math.abs(c.distance-a.distance)<.60){h.candidateVisible++;const n=bounds.findIndex(q=>c.faceIndex<q.end);if(n>=0){h.perPanel.add(n);const name=bounds[n].p.id;h.perFamily[name]=(h.perFamily[name]??0)+1;}}
   else h.candidateOverNonhost++;
  } else if(stockhost)h.stockHostNoCandidate++;
 }
 h.perPanel=h.perPanel.size;hist.push(h);
}
writeFileSync(join(publish,planar?'planar-visibility-receipt.json':'visibility-receipt.json'),JSON.stringify({source:src.source,scope:'CPU exact stock/candidate mesh ray test inside source screen target rectangle. No live GPU, district cover filtering, household alpha derivative or lighting certification; source far shell mesh identical in stock and trial. Counts samples, not pixel coverage.',camera:R,sourceBoundingBox:d.bounds,results:hist},null,2)+'\n');console.log(hist);
