import {cells,city,mod,nativeInfo,currentHashes,showsFar} from './native.mjs';
import {FarArtPilot} from './v31-far-art-pilot.ts';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [dataPath,out,cameraFile]=process.argv.slice(4),raw=JSON.parse(gunzipSync(readFileSync(dataPath))),shots=JSON.parse(readFileSync(cameraFile));
const s=shots.find(x=>x.id==='inspection/harbour-west-span');assert(s);
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts'),{inOrder}=await mod('src/draw/whole.ts');
const {CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const stream=new CellStream({}, {has:id=>cells.has(id)});const eye=s.eye,near=stream.wanted(s.hero,{x:0,y:0,z:0}),e={x:eye[0],y:eye[1],z:eye[2]};
const risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(s.hero,c.box))<=130);
const candidateGates=[];
const allowed=raw.cells.filter(r=>{
 if(!cells.has(r.cell)){candidateGates.push({piece:r.piece,cell:r.cell,reason:'missing'});return false;}
 const b=cells.solid(r.cell).boxes.find(b=>b.nth===r.nth&&b.piece===r.pieceIndex&&b.x===r.center[0]&&b.y===r.center[1]&&b.z===r.center[2]);
 const covers=b?risk.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id):[],skyline=b&&coveredBy(b.was??b,skylineCard.covers);
 const reason=!b?'missing current row':r.piece==='290'?'split-owner-held':near.has(r.cell)?'near cell stock only':!showsFar(b)?'not far':covers.length?'possible covered by dressed district':skyline?'skyline held':null;
 candidateGates.push({piece:r.piece,cell:r.cell,nth:r.nth,reason,covers,skyline:!!skyline,near:near.has(r.cell)});
 return !reason;
});
const pilot=new FarArtPilot(cells,{...raw,cells:allowed});assert.equal(pilot.accepted,allowed.length);
const camera=new THREE.PerspectiveCamera(s.fov,1.6,.2,2400);camera.position.fromArray(eye);camera.lookAt(new THREE.Vector3(...s.target));camera.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth);
const b64=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64'),encode=m=>({pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),at:m.at});
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.paint?.buffer??new Uint8Array()),Buffer.from(m.idx.buffer)])).digest('hex');
const rows=[];let skippedEmpty=0,skippedFrustum=0;
for(const id of inOrder(cells.ids)){
 const isNear=near.has(id),absent=b=>!isNear&&!showsFar(b),stock=cells.make(id,absent).mesh;
 if(!stock.idx.length){skippedEmpty++;continue}
 const a=toGeometry(stock);a.computeBoundingBox();
 const worldBox=a.boundingBox.clone().translate(new THREE.Vector3(...stock.at));
 if(!frustum.intersectsBox(worldBox)){skippedFrustum++;a.dispose();continue;}
 const candidate=(!isNear&&allowed.some(r=>r.cell===id))?pilot.make(id,absent):stock;
 const stockHash=hash(stock),candidateHash=candidate===stock?stockHash:hash(candidate),changed=stockHash!==candidateHash;
 const capacity=isNear?null:pilot.most(id,b=>!showsFar(b)),stockRoom=isNear?null:cells.most(id,b=>!showsFar(b));
 if(!isNear){
  assert(stockRoom.vertices>=a.attributes.position.count&&stockRoom.indices>=a.index.count);
  assert(capacity.vertices>=candidate.pos.length/3&&capacity.indices>=candidate.idx.length);
  assert(capacity.vertices>=stockRoom.vertices&&capacity.indices>=stockRoom.indices);
 }else assert(!changed);
 rows.push({id,tier:isNear?'near':'far',stock:encode(stock),candidate:changed?encode(candidate):null,stockHash,candidateHash,changed,stockTriangles:stock.idx.length/3,candidateTriangles:candidate.idx.length/3,stockRoom,capacity,bounds:{min:worldBox.min.toArray(),max:worldBox.max.toArray()}});
 a.dispose();
}
const cameraInfo={...s,scope:'Actual archived harbour west eye+hero reaimed at existing span; native source near-cell request at zero velocity, all intersecting exact current native FAR/near cells, omitted dynamic district dressing/actors/weather; conservative cover gating for art only.'};
assert(rows.filter(r=>r.changed).length===2);assert(rows.some(r=>r.tier==='near'));assert(rows.some(r=>r.tier==='far'));
const field={nativeInfo,sourceHashes:currentHashes(),camera:cameraInfo,palette:city.palette,rows,accepted:pilot.accepted,held:pilot.held};
const content=JSON.stringify(field);writeFileSync(join(out,'whole-preview-data.json.gz'),gzipSync(content,{level:9}));
const receipt={nativeInfo,sourceHashes:currentHashes(),camera:cameraInfo,nearRequested:[...near.keys()],possibleCardRisk: risk.map(c=>c.id),candidateGates,frustumCells:rows.length,skippedEmpty,skippedFrustum,sourceNativeCells:cells.ids.length,accepted:pilot.accepted,held:pilot.held,rows:rows.map(({stock,candidate,...r})=>r),dataSHA256:createHash('sha256').update(content).digest('hex'),scope:'Actual all source cells whose stock native world bounds intersect inspection camera frustum; original requested near meshes and FAR native geometry, candidate only exact allowed 2 target FAR cells after conservative district/skyline/near gates. No live dynamic dress or gameplay.'};
writeFileSync(join(out,'frustum-native-data-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log({near:rows.filter(r=>r.tier==='near').length,far:rows.filter(r=>r.tier==='far').length,sourceTriangles:rows.reduce((n,r)=>n+r.stockTriangles,0),candidateTriangles:rows.reduce((n,r)=>n+r.candidateTriangles,0),candidateGates,skippedEmpty,skippedFrustum});
