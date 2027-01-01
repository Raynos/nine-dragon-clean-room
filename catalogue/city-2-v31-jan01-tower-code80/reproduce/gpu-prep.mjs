import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {cells,city,nativeInfo,showsFar,mod} from './native-current.mjs';
const out=process.argv[4],lens=process.argv[5]??'zone/golden-carp';
const root=JSON.parse(readFileSync(join(out,'publish/native-source-receipt.json')));
const receipt=root.receipts.find(x=>x.id===lens);assert(receipt);
const rows=JSON.parse(gunzipSync(readFileSync(join(out,'publish/owner-register.json.gz')))).candidates;
const layout=JSON.parse(readFileSync(join(out,'publish/ward-mask-layout.json')));
const atlas=gunzipSync(readFileSync(join(out,'publish/ward-opacity-mask.r8.gz')));
const hash=b=>createHash('sha256').update(b).digest('hex'),buf=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength),b64=x=>buf(x).toString('base64'),meshHash=m=>hash(Buffer.concat([buf(m.pos),buf(m.nrm),buf(m.idx),buf(m.paint??new Uint8Array())]));
assert.equal(hash(atlas),layout.textureSHA256);
const data=[];
for(const r of receipt.bank){const id=r.id,keep=b=>r.near||showsFar(b),bs=cells.solid(id).boxes.filter(keep),m=cells.make(id,b=>!keep(b)).mesh;
 assert.equal(meshHash(m),r.stockSHA256);assert.equal(m.pos.length/3,r.vertices);assert.equal(m.idx.length/3,r.triangles);
 const uv=new Float32Array(m.pos.length/3*2); // non-target UV maps to center reserved zero texel
 for(let j=0;j<uv.length;j+=2){uv[j]=.5/layout.width;uv[j+1]=.5/layout.height}
 for(const tag of r.tags){const row=rows[tag.tag],b=bs[(tag.vertex-16)/24];assert.equal(city.city.pieces[b.piece].id,row.piece);assert.equal(b.nth,row.sourceNth);assert.equal(row.cell,id);assert.equal(row.face,4);assert(!r.near);
   const idx=rows[tag.tag].tag+1,T=layout.tileSize,tx=idx%layout.columns*T,ty=Math.floor(idx/layout.columns)*T;
   const f=row.front,a=f.turn*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a);
   for(let j=tag.vertex;j<tag.vertex+4;j++){const x=m.pos[j*3]+m.at[0],y=m.pos[j*3+1]+m.at[1],z=m.pos[j*3+2]+m.at[2];
    const u=((x-f.at[0])*ca-(z-f.at[2])*sa)/f.wide,v=(y-f.at[1])/f.high;
    assert(u>=-.002&&u<=1.002&&v>=-.002&&v<=1.002,'source face rotated UV extent');
    uv[j*2]=(tx+Math.min(T-1e-4,Math.max(0,u*T)))/layout.width;uv[j*2+1]=(ty+Math.min(T-1e-4,Math.max(0,v*T)))/layout.height;
   }
 }
 assert.equal(meshHash(m),r.stockSHA256);
 data.push({id,near:r.near,stockRoom:{vertices:r.vertices,indices:r.triangles*3},stock:{at:m.at,pos:b64(m.pos),nrm:b64(m.nrm),idx:b64(m.idx),paint:m.paint?b64(m.paint):null},uv:b64(uv),stockSHA256:r.stockSHA256,uvSHA256:hash(buf(uv)),tagCount:r.tags.length})
}
mkdirSync(join(out,'gpu','public'),{recursive:true});const file=join(out,'gpu','public',lens.replace('/','-')+'.json.gz');
writeFileSync(file,gzipSync(JSON.stringify({nativeInfo,palette:city.palette,camera:{eye:receipt.eye,target:receipt.at,fov:receipt.fov,near:.1},atlas:{width:layout.width,height:layout.height,sha:layout.textureSHA256,b64:atlas.toString('base64')},rows:data,admitted:receipt.selectedOwners}),{level:4}));
writeFileSync(join(out,'publish',lens.replace('/','-')+'-gpu-preflight-receipt.json'),JSON.stringify({nativeInfo,lens,sourceCells:data.length,sourceTriangles:receipt.triangles,nearSourceCells:receipt.nearCells,taggedOutwardOwners:receipt.selectedOwners,atlasSHA256:layout.textureSHA256,geometryBytes:data.reduce((s,x)=>s+x.stockRoom.vertices*19+x.stockRoom.indices*4,0),optionalUVBytes:data.reduce((s,x)=>s+x.stockRoom.vertices*8,0),rows:data.map(({id,near,stockRoom,stockSHA256,uvSHA256,tagCount})=>({id,near,stockRoom,stockSHA256,uvSHA256,tagCount})),scope:'Independently fresh exact native source cell re-extraction; stock pos/nrm/index/paint byte hashes match earlier source. New UV mask attribute only, no native geometry changes.'},null,2));
console.log('GPU preflight',lens,data.length,receipt.selectedOwners,file);
