import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {cells,city,nativeInfo,showsFar,THIN_PHONE,mod,currentHashes} from './native-current.mjs';
const out=process.argv[4],lens=process.argv[5]??'zone/golden-carp';
const root=JSON.parse(readFileSync(join(out,'publish/office-native-source-receipt.json')));
const receipt=root.receipts.find(x=>x.id===lens);assert(receipt);
const reg=JSON.parse(gunzipSync(readFileSync(join(out,'publish/office-owner-and-pane-register.json.gz')))),rows=reg.rows;
const hash=b=>createHash('sha256').update(b).digest('hex'),buf=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength),b64=x=>buf(x).toString('base64'),meshHash=m=>hash(Buffer.concat([buf(m.pos),buf(m.nrm),buf(m.idx),buf(m.paint??new Uint8Array())]));
const {joinMesh}=await mod('src/page/cells.ts');
const {hash:sourceHash}=await mod('src/fronts/plain.ts');
const banks=new Map();for(const id of cells.ids)for(const b of cells.solid(id).boxes){const p=city.city.pieces[b.piece];if(!p)continue;const k=String(p.id);if(!banks.has(k))banks.set(k,[]);banks.get(k).push([id,b,p]);}
const keys=new Set(),pairs=new Set(),litPairs=new Set();let count=0,lit=0,area=0,minSeed=Infinity;
for(const row of rows){const a=banks.get(String(row.piece));assert.equal(a.length,1);const [id,b,p]=a[0];assert(id===row.cell&&b.nth===row.sourceNth&&b.piece===row.pieceIndex&&p.g===row.group&&b.paint?.as===25&&showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.near&&!b.pitch&&!b.inside&&!b.was&&!b.hull&&!b.room&&!b.since);const m=joinMesh([b],undefined,[0,0,0]);assert.equal(meshHash(m),row.sourceHash);
 for(const f of row.faces){assert([0,1,4,5].includes(f.face));const vi=f.face*4;const pos=[0,1,2,3].map(i=>Array.from(m.pos.slice((vi+i)*3,(vi+i+1)*3)));assert.deepEqual(pos,f.pos);const N=Array.from(m.nrm.slice(f.face*16,f.face*16+3)).map(x=>x/127);assert.deepEqual(N,f.normal);assert.equal(m.paint[vi*3+2],f.own);
  const d=(x,y)=>Math.hypot(...x.map((k,i)=>k-y[i]));const area0=d(pos[1],pos[0])*d(pos[3],pos[0]);assert(Math.abs(area0-f.area)<1e-6);area+=area0;
  const x0=Math.floor(Math.min(...pos.map(p=>p[f.alongAxis]))/1.6),x1=Math.ceil(Math.max(...pos.map(p=>p[f.alongAxis]))/1.6),y0=Math.floor(Math.min(...pos.map(p=>p[1]))/3.8),y1=Math.ceil(Math.max(...pos.map(p=>p[1]))/3.8);assert.equal(f.panes.length,(x1-x0)*(y1-y0));
  for(const q of f.panes){assert(q.col>=x0&&q.col<x1&&q.row>=y0&&q.row<y1);const k=[row.piece,f.face,q.col,q.row].join('|');assert(!keys.has(k));keys.add(k);const deskCol=Math.floor(q.col/2),toneSeed=q.col+q.row*131+f.own*17+500,deskSeed=deskCol+9000+q.row*37+f.own*13;assert.equal(q.deskCol,deskCol);assert.equal(q.toneSeed,toneSeed);assert.equal(q.deskSeed,deskSeed);assert.equal(q.originalPaneTone,sourceHash(toneSeed));assert.equal(q.originalDesk,sourceHash(deskSeed));assert.equal(q.lit,sourceHash(deskSeed)>=.88);const pair=[row.piece,f.face,deskCol,q.row].join('|');pairs.add(pair);if(q.lit){lit++;litPairs.add(pair);}count++;minSeed=Math.min(minSeed,toneSeed,deskSeed);
  }
 }
}
const data=[];
for(const r of receipt.bank){const id=r.id,keep=b=>r.near||showsFar(b),bs=cells.solid(id).boxes.filter(keep),m=cells.make(id,b=>!keep(b)).mesh;
 assert.equal(meshHash(m),r.stockSHA256);assert.equal(m.pos.length/3,r.vertices);assert.equal(m.idx.length/3,r.triangles);
 const tags=new Float32Array(m.pos.length/3);tags.fill(-1);
 for(const tag of r.tags){const row=rows[tag.tag],b=bs[tag.vertex/24];assert.equal(city.city.pieces[b.piece].id,row.piece);assert.equal(b.nth,row.sourceNth);assert.equal(row.cell,id);assert(!r.near);
   for(const f of row.faces){const vi=tag.vertex+f.face*4;for(let j=0;j<4;j++){const i=vi+j;assert.equal((m.nrm[i*4+3]&127),25);assert.equal(m.paint[i*3+2],f.own);for(let a=0;a<3;a++)assert(Math.abs(m.pos[i*3+a]+m.at[a]-f.pos[j][a])<.0001,'source vertex exact within Float32 world regrouping');tags[i]=tag.tag;}}
 }
 assert.equal(meshHash(m),r.stockSHA256);assert.equal(tags.filter(x=>x>=0).length,r.tags.length*16);
 data.push({id,near:r.near,stockRoom:{vertices:r.vertices,indices:r.triangles*3},stock:{at:m.at,pos:b64(m.pos),nrm:b64(m.nrm),idx:b64(m.idx),paint:m.paint?b64(m.paint):null},tags:b64(tags),stockSHA256:r.stockSHA256,tagsSHA256:hash(buf(tags)),tagCount:r.tags.length})
}
mkdirSync(join(out,'gpu','public'),{recursive:true});const file=join(out,'gpu','public',lens.replace('/','-')+'.json.gz');
writeFileSync(file,gzipSync(JSON.stringify({nativeInfo,palette:city.palette,camera:{eye:receipt.eye,target:receipt.at,fov:receipt.fov,near:.1},rows:data,admitted:receipt.selectedOwners}),{level:4}));
const proof={nativeInfo,lens,sourceCells:data.length,sourceTriangles:receipt.triangles,nearSourceCells:receipt.nearCells,taggedOutwardOwners:receipt.selectedOwners,allOriginalOwners:rows.length,allSourceFaces:rows.length*4,area,originalProceduralPaneIdentities:count,originalPairedDeskIdentities:pairs.size,litPaneOccurrences:lit,litDeskPairs:litPairs.size,minSeed,geometryBytes:data.reduce((s,x)=>s+x.stockRoom.vertices*19+x.stockRoom.indices*4,0),optionalTagBytes:data.reduce((s,x)=>s+x.stockRoom.vertices*4,0),rows:data.map(({id,near,stockRoom,stockSHA256,tagsSHA256,tagCount})=>({id,near,stockRoom,stockSHA256,tagsSHA256,tagCount})),scope:'Independent native re-extraction of original pos/nrm/paint/index bytes, owner phase, exact procedural pane and paired desk source seeds, lit desk IDs, all original current source camera banks. Only new tag attribute on exact upright FAR original faces; no geometry changes.'};
writeFileSync(join(out,'publish',lens.replace('/','-')+'-office-gpu-preflight-receipt.json'),JSON.stringify(proof,null,2));console.log('GPU preflight',lens,data.length,receipt.selectedOwners,'panes',count,'pairs',pairs.size,'lit',lit,'area',area,file);
