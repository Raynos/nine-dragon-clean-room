import {writeFileSync} from 'node:fs';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes} from '../area/native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const {CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const eye=[280,307,280],at=[120,300,140],fov=40,W=960,H=600,h={x:280,y:304,z:280},e={x:280,y:307,z:280};
const near=new CellStream({}, {has:id=>cells.has(id)}).wanted(h,{x:0,y:0,z:0}),risks=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130),sure=risks.filter(c=>Math.min(away(e,c.box),away(h,c.box))<=90);
const camera=new THREE.PerspectiveCamera(fov,1.6,.1,2400);camera.position.fromArray(eye);camera.lookAt(new THREE.Vector3(...at));camera.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
const rays=[];
const raycaster=new THREE.Raycaster(),v=new THREE.Vector3(),mat=new THREE.MeshBasicMaterial({side:process.env.FRONT_ONLY?THREE.FrontSide:THREE.DoubleSide});
for(let y=12;y<600;y+=25)for(let x=515;x<920;x+=20){raycaster.setFromCamera(new THREE.Vector2((x+.5)*2/W-1,1-(y+.5)*2/H),camera);rays.push({pixel:[x,y],ray:raycaster.ray.clone(),hit:null})}
let triangles=0,ncells=0;
for(const id of cells.ids){
 const isNear=near.has(id),accepted=b=>isNear||showsFar(b),m=cells.make(id,b=>!accepted(b)).mesh;
 const g=toGeometry(m);g.computeBoundingBox();const bbox=g.boundingBox.clone().translate(new THREE.Vector3(...m.at));
 if(!frustum.intersectsBox(bbox)){g.dispose();continue}
 const mesh=new THREE.Mesh(g,mat);mesh.position.fromArray(m.at);mesh.updateMatrixWorld(); const bs=cells.solid(id).boxes.filter(accepted);
 triangles+=m.idx.length/3;ncells++;
 for(const t of rays){
  const first=t.ray.intersectBox(bbox,v);if(!first)continue;if(t.hit&&first.distanceTo(t.ray.origin)>t.hit.distance+.01&&!bbox.containsPoint(t.ray.origin))continue;
  raycaster.ray.copy(t.ray);raycaster.far=t.hit?.distance??2400;const hit=raycaster.intersectObject(mesh)[0];if(!hit||t.hit?.distance<=hit.distance)continue;
  const index=Math.floor(hit.face.a/24),b=bs[index],p=Number.isInteger(b?.piece)?city.city.pieces[b.piece]:null;
  const normal=hit.face.normal.toArray();const face=b?Math.floor((hit.face.a%24)/4):null;
  t.hit={triangleIndex:hit.faceIndex,landTriangleOrdinal:b?null:hit.faceIndex-bs.length*12,kindByte:(m.nrm[hit.face.a*4+3]&127),triangleVertices:[hit.face.a,hit.face.b,hit.face.c].map(k=>Array.from(m.pos.slice(k*3,k*3+3)).map((v,i)=>v+m.at[i])),distance:hit.distance,point:hit.point.toArray(),normal,face,cell:id,row:b?.nth??null,piece:p?.id??null,activePieceIndex:b?.piece??null,group:p?.g??null,kind:p?.kind??null,owner:b?.of??null,paint:b?.paint??null,center:b?[b.x,b.y,b.z]:null,half:b?[b.hx,b.hy,b.hz]:null,rot:b?.rot??null,hull:!!b?.hull,inside:!!b?.inside,hasWas:!!b?.was,nearCell:isNear,farEligible:b?showsFar(b):false,phoneEligible:b?showsFar(b,THIN_PHONE):false,possibleCards130:b?risks.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id):[],possibleCards90:b?sure.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id):[],skylineCover:b?coveredBy(b.was??b,skylineCard.covers):false};
 }
 g.dispose();
}
const data={source:nativeInfo,culling:process.env.FRONT_ONLY?'FrontSide':'DoubleSide',scope:'Sparse current stock native triangle first-hit rays exactly matched to lower ring inspection CPU lens. NOT game capture; no live cover exclusions or dynamic dressing, GPU lighting, fog, or offshore scene. Grid samples measure rectangular screenshot ROI, not exact whole-image pixel-area.',eye,at,fov,W,H,roi:{xMin:515,xMax:919,yMin:12,yMax:599,stepX:20,stepY:25},triangles,ncells,rays:rays.map(({pixel,hit})=>({pixel,hit})),sourceHashes:currentHashes()};
writeFileSync(process.argv[4],JSON.stringify(data,null,2)+'\n');
console.log('complete rays',rays.length,'hits',rays.filter(r=>r.hit).length,'cells',ncells);
