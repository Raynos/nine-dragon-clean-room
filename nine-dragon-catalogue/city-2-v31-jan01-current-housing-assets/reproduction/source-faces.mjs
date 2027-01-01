import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes,gitRead} from './native.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';import {join} from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const q=JSON.parse(gunzipSync(readFileSync(process.argv[4]))),out=process.argv[5];mkdirSync(out,{recursive:true});
const {joinMesh}=await mod('src/page/cells.ts'),{thrown,washOf,wakes}=await mod('src/fronts/plain.ts'),{cellMid}=await mod('src/core/space.ts');
const by=new Map(q.rows.map(r=>[r.cell+'|'+r.row+'|'+r.pieceIndex,r])),targets=[],owners=[],held=[];
for(const cell of cells.ids){const all=cells.solid(cell).boxes, want=all.filter(b=>by.has(cell+'|'+b.nth+'|'+b.piece));if(!want.length)continue;
 const desktop=all.filter(b=>showsFar(b)),phone=all.filter(b=>showsFar(b,THIN_PHONE)),dm=cells.make(cell,b=>!showsFar(b)).mesh,pm=cells.make(cell,b=>!showsFar(b,THIN_PHONE)).mesh;
 const origin=dm.at;
 for(const b of want){const key=cell+'|'+b.nth+'|'+b.piece,r=by.get(key);const di=desktop.indexOf(b),pi=phone.indexOf(b);assert(di>=0&&pi>=0);
  const m=joinMesh([b],undefined,[0,0,0]),mh=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint.buffer)])).digest('hex');assert.equal(mh,r.nativeMeshHash);
  const slice=(m,i)=>({pos:m.pos.slice(i*72,i*72+72),nrm:m.nrm.slice(i*96,i*96+96),paint:m.paint.slice(i*72,i*72+72),idx:Uint32Array.from(m.idx.slice(i*36,i*36+36),x=>x-i*24)});
  const sd=slice(dm,di),sp=slice(pm,pi);let equal=true;for(const k of ['pos','nrm','paint','idx'])equal&&=Buffer.from(sd[k].buffer).equals(Buffer.from(sp[k].buffer));
  if(!equal){held.push({piece:r.piece,reason:'actual native desktop/phone original per-row bytes differ'});continue}
  const localExpected=joinMesh([b],undefined,origin),epsilon=Math.max(...sd.pos.map((x,i)=>Math.abs(x-localExpected.pos[i])));if(epsilon>.0025){held.push({piece:r.piece,reason:'actual source cell squeeze exceeds 2.5mm',epsilon});continue}
  const world=sd.pos.slice();for(let i=0;i<world.length;i++)world[i]+=origin[i%3];
  const stockFaces=[];let eligible=true;for(let face=0;face<6;face++){const ids=[0,1,2,3].map(i=>i+face*4),faceCoord=ids.map(i=>sd.paint[i*3+1]),coords=[Math.min(...faceCoord),Math.max(...faceCoord)],own=sd.paint[ids[0]*3+2],facePos=ids.map(i=>Array.from(world.slice(3*i,3*i+3))),faceLocalPos=ids.map(i=>Array.from(sd.pos.slice(3*i,3*i+3))),normal=Array.from(sd.nrm.slice(ids[0]*4,ids[0]*4+3)).map(v=>v/127);
  stockFaces.push({face,world:facePos,local:faceLocalPos,normal,indices:Array.from(sd.idx.slice(6*face,6*face+6),x=>x-4*face),paint:ids.map(i=>Array.from(sd.paint.slice(i*3,i*3+3)))});
  if(![0,1,4,5].includes(face))continue;if(coords[1]<=coords[0]){eligible=false;continue}
  const housing=b.paint.as>=64,tall=b.paint.as===80?3.2:3,phase=b.paint.as===80?0:housing?(b.paint.as-64)/12:0,bays=[];
  if(housing)for(let j=Math.floor((b.y-b.hy)/tall-phase);j<=Math.floor((b.y+b.hy)/tall-phase);j++)for(let i=coords[0];i<coords[1];i++){
   let t=thrown(i,j,own,(j+phase)*tall);t.behind=wakes(t,99,0,j,b.paint.as!==80);
   bays.push({i,j,...t,base:washOf(.5,(j+phase)*tall,city.palette[b.paint.tint],b.paint.as!==80)});
  }
  targets.push({id:r.stockIndex*6+face,piece:r.piece,row:b.nth,activePieceIndex:b.piece,group:r.group,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},kind:r.kind,normal,face,facePos,faceLocalPos,origin,faceCoord,coords,own,paint:b.paint,meshHash:mh,cellMeshHash:createHash('sha256').update(Buffer.concat([Buffer.from(sd.pos.buffer),Buffer.from(sd.nrm.buffer),Buffer.from(sd.idx.buffer),Buffer.from(sd.paint.buffer)])).digest('hex'),bays,phase,tall,design:r.design,firstHitByLens:r.firstHitByLens});
  }
  if(!eligible){for(let i=targets.length-1;i>=0;i--)if(targets[i].piece===r.piece)targets.splice(i,1);held.push({piece:r.piece,reason:'source upright face has zero native aperture pitch'});continue}
  owners.push({piece:r.piece,row:b.nth,cell,source:{...r,rot:b.rot??{x:0,y:0,z:0,w:1}},stockFaces,maxActualCornerEpsilon:epsilon,desktopPhoneBytesExact:equal});
 }
}
const rec={source:nativeInfo,queueOwners:q.rows.length,admittedOwners:owners.length,sourceFaces:targets.length,held,actualDesktopPhonePerOwnerExact:owners.length,actualSourceCellCount:new Set(owners.map(r=>r.cell)).size,sourceBlobHashes:currentHashes(),scope:'Current tar-pinned source; current native whole box exact row mesh hash, both actual joined Cells.make stock desktop/phone original position/normal/paint/index bytes equal; no cuts/hulls, original top/bottom faces stock.'};
writeFileSync(join(out,'native-faces.json.gz'),gzipSync(JSON.stringify({receipt:rec,targets,palette:city.palette}),{level:9}));writeFileSync(join(out,'whole-source-owners.json.gz'),gzipSync(JSON.stringify(owners),{level:9}));writeFileSync(join(out,'source-receipt.json'),JSON.stringify(rec,null,2)+'\n');
console.log(owners.length,targets.length,'held',held.length,JSON.stringify(held.slice(0,4)));
